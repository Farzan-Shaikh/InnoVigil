// Enquiry form with a configured endpoint: validation, sending, success and failure.
//
// Needs a build made with VITE_ENQUIRY_ENDPOINT, served separately, and the same
// URL in QA_ENQUIRY_ENDPOINT. Use a reserved .invalid host so nothing can reach a
// real service; every request to it is intercepted here (nothing leaves the browser):
//   $env:VITE_ENQUIRY_ENDPOINT='https://enquiry.mock.invalid/submit'
//   npx vite build --outDir .research/final-review/build-mock
//   npx vite preview --outDir .research/final-review/build-mock --port 4181 --strictPort --bypass-lock
//   $env:QA_BASE_URL='http://localhost:4181'; $env:QA_ENQUIRY_ENDPOINT='https://enquiry.mock.invalid/submit'
//   npx playwright test tests/e2e/enquiry-configured.spec.js --project=chromium
// Without QA_ENQUIRY_ENDPOINT the spec is skipped: the default build has no
// endpoint, and contact.spec.js checks that the form then says it cannot send.
import { test, expect } from '@playwright/test';
import { contactPage } from '../../src/content/pages.js';
import { open } from './helpers.js';

const ENDPOINT = process.env.QA_ENQUIRY_ENDPOINT;
const copy = contactPage.form;

const reservedHost = (url) => {
  try {
    return new URL(url).hostname.endsWith('.invalid');
  } catch {
    return false;
  }
};
test.skip(!ENDPOINT, 'QA_ENQUIRY_ENDPOINT not set: run against a build made with VITE_ENQUIRY_ENDPOINT (see the header)');
test.skip(Boolean(ENDPOINT) && !reservedHost(ENDPOINT), 'QA_ENQUIRY_ENDPOINT must use a reserved .invalid host');

/** Intercepts the endpoint: records each request and answers with `reply(route, n)`. */
async function mockEndpoint(page, reply) {
  const calls = [];
  // Anything else on the .invalid host would also be intercepted, never sent.
  await page.route(/^https:\/\/[^/]*\.invalid\//, async (route) => {
    const req = route.request();
    calls.push({ method: req.method(), url: req.url(), headers: req.headers(), body: req.postData() });
    await reply(route, calls.length);
  });
  return calls;
}

async function fillValid(form) {
  await form.locator('input[name="name"]').fill('QA Reviewer');
  await form.locator('input[name="organisation"]').fill('Test organisation');
  await form.locator('input[name="email"]').fill('qa@example.com');
  await form.locator('input[name="phone"]').fill('+91 00000 00000');
  await form.locator('select[name="sector"]').selectOption('healthcare');
  await form.getByText('Access control', { exact: true }).click();
  await form.getByText('CCTV surveillance', { exact: true }).click();
  await form.locator('textarea[name="message"]').fill('Automated test of the enquiry form, not a real enquiry.');
}

test.describe('enquiry form, endpoint configured (requests intercepted)', () => {
  test('starts ready to send: no "not connected" notice, the submit button is enabled', async ({ page }) => {
    await open(page, '/contact');
    const form = page.locator('main form');
    await expect(form).not.toContainText(copy.notConfigured);
    const submit = form.locator('button[type="submit"]');
    await expect(submit).toBeEnabled();
    await expect(submit).not.toHaveAttribute('aria-disabled', 'true');
    await expect(submit).toHaveText('Send enquiry');
  });

  test('validation: empty and invalid fields are flagged, focus goes to the first, nothing is sent', async ({ page }) => {
    const calls = await mockEndpoint(page, (route) => route.fulfill({ status: 200, body: '{}' }));
    await open(page, '/contact');
    const form = page.locator('main form');
    await form.locator('button[type="submit"]').click();
    const name = form.locator('input[name="name"]');
    await expect(name).toHaveAttribute('aria-invalid', 'true');
    await expect(form.locator('input[name="email"]')).toHaveAttribute('aria-invalid', 'true');
    await expect(form.locator('textarea[name="message"]')).toHaveAttribute('aria-invalid', 'true');
    await expect(name).toBeFocused();
    await expect(form).toContainText('Please enter your name.');
    await expect(form).toContainText('Please enter your email address.');
    await expect(form).toContainText('Please describe your requirement (at least 10 characters).');
    // Error text is linked to its field and announced politely.
    const describedBy = await name.getAttribute('aria-describedby');
    await expect(page.locator(`[id="${describedBy}"]`)).toHaveText('Please enter your name.');
    await expect(page.locator(`[id="${describedBy}"]`)).toHaveAttribute('aria-live', 'polite');

    // A malformed address is caught too; fixed fields clear their error.
    await name.fill('QA Reviewer');
    await form.locator('input[name="email"]').fill('not-an-address');
    await form.locator('textarea[name="message"]').fill('Long enough requirement text.');
    await form.locator('button[type="submit"]').click();
    await expect(form).toContainText('Please enter a valid email address.');
    await expect(name).not.toHaveAttribute('aria-invalid', 'true');
    await expect(form.locator('input[name="email"]')).toBeFocused();
    expect(calls).toEqual([]);
  });

  test('sending, then success: one JSON POST with the form data, a confirmation, the form cleared', async ({ page }) => {
    let release;
    const gate = new Promise((r) => {
      release = r;
    });
    const calls = await mockEndpoint(page, async (route) => {
      await gate; // hold the response to observe the sending state
      await route.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' });
    });
    await open(page, '/contact');
    const form = page.locator('main form');
    await fillValid(form);
    const submit = form.locator('button[type="submit"]');
    await submit.click();

    await expect(submit).toHaveText(copy.sending);
    await expect(submit).toHaveAttribute('aria-disabled', 'true');
    // The fields sit in a disabled fieldset while the request is pending.
    await expect(form.locator('input[name="name"]')).toBeDisabled();
    await expect(form.locator('textarea[name="message"]')).toBeDisabled();
    // A second click while sending sends nothing more.
    await submit.click({ force: true });
    release();

    const status = form.locator('[role="status"]');
    await expect(status).toHaveText(copy.sent);
    expect(calls).toHaveLength(1);
    const [call] = calls;
    expect(call.method).toBe('POST');
    expect(call.url).toBe(ENDPOINT);
    expect(call.headers['content-type']).toContain('application/json');
    const body = JSON.parse(call.body);
    expect(body).toMatchObject({
      name: 'QA Reviewer',
      organisation: 'Test organisation',
      email: 'qa@example.com',
      phone: '+91 00000 00000',
      sector: 'healthcare',
      message: 'Automated test of the enquiry form, not a real enquiry.',
    });
    expect(body.interests.sort()).toEqual(['access-control', 'cctv']);
    expect(body).not.toHaveProperty('company_website'); // the honeypot is never sent
    await expect(form.locator('input[name="name"]')).toHaveValue('');
    await expect(form.locator('textarea[name="message"]')).toHaveValue('');
    // After a confirmed send the form does not invite a duplicate.
    await expect(submit).toHaveAttribute('aria-disabled', 'true');
  });

  for (const [name, reply] of [
    ['a server error (HTTP 500)', (route) => route.fulfill({ status: 500, body: 'error' })],
    ['a network failure', (route) => route.abort('failed')],
  ]) {
    test(`failure on ${name}: an error message, the data kept, sending possible again`, async ({ page }) => {
      const calls = await mockEndpoint(page, (route, n) => (n === 1 ? reply(route) : route.fulfill({ status: 200, body: '{}' })));
      await open(page, '/contact');
      const form = page.locator('main form');
      await fillValid(form);
      const submit = form.locator('button[type="submit"]');
      await submit.click();
      const status = form.locator('[role="status"]');
      await expect(status).toHaveText(copy.failed);
      await expect(status).toHaveClass(/text-danger/);
      // Nothing pretends to have been sent, and the visitor's text is not lost.
      await expect(form).not.toContainText(copy.sent);
      await expect(form.locator('input[name="name"]')).toHaveValue('QA Reviewer');
      await expect(form.locator('textarea[name="message"]')).toHaveValue('Automated test of the enquiry form, not a real enquiry.');
      await expect(submit).toBeEnabled();
      await expect(submit).toHaveText('Send enquiry');
      // A retry goes through.
      await submit.click();
      await expect(status).toHaveText(copy.sent);
      expect(calls).toHaveLength(2);
    });
  }

  test('the honeypot field blocks automated submissions without a request', async ({ page }) => {
    const calls = await mockEndpoint(page, (route) => route.fulfill({ status: 200, body: '{}' }));
    await open(page, '/contact');
    const form = page.locator('main form');
    await fillValid(form);
    await form.locator('input[name="company_website"]').evaluate((el) => {
      el.value = 'https://spam.example';
    });
    await form.locator('button[type="submit"]').click();
    await page.waitForTimeout(400);
    expect(calls).toEqual([]);
    await expect(form).not.toContainText(copy.sent);
  });
});
