// Enquiry form: validation, sending, success and failure, on desktop and phone.
// Every request to /api/enquiry is intercepted in the browser: nothing reaches a
// server, and no email is sent. The last test answers with the real function
// (server/enquiry/handler.js) and a fake Resend, so the two sides are checked together.
import { test, expect } from '@playwright/test';
import { contactPage } from '../../src/content/pages.js';
import { ENQUIRY_ENDPOINT } from '../../src/lib/enquiry.js';
import { createEnquiryHandler } from '../../server/enquiry/handler.js';
import { open } from './helpers.js';

const copy = contactPage.form;
const SENT = `${copy.sentTitle} ${copy.sentText}`;
const OK = { status: 200, contentType: 'application/json', body: '{"ok":true}' };
const refusal = (status, code, extra) => ({ status, contentType: 'application/json', body: JSON.stringify({ ok: false, code, ...extra }) });

/** Intercepts the endpoint: records each request and answers with `reply(route, n)`. */
async function mockEndpoint(page, reply) {
  const calls = [];
  await page.route(`**${ENQUIRY_ENDPOINT}`, async (route) => {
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

test.describe('enquiry form (requests intercepted)', () => {
  test('starts ready to send: the submit button is enabled, no message is shown', async ({ page }) => {
    await open(page, '/contact');
    const form = page.locator('main form');
    await expect(form.locator('[role="status"]')).toBeEmpty();
    const submit = form.locator('button[type="submit"]');
    await expect(submit).toBeEnabled();
    await expect(submit).not.toHaveAttribute('aria-disabled', 'true');
    await expect(submit).toHaveText('Send enquiry');
  });

  test('validation: empty and invalid fields are flagged, focus goes to the first, nothing is sent', async ({ page }) => {
    const calls = await mockEndpoint(page, (route) => route.fulfill(OK));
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
      await route.fulfill(OK);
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
    await expect(status).toHaveText(SENT);
    expect(calls).toHaveLength(1);
    const [call] = calls;
    expect(call.method).toBe('POST');
    expect(new URL(call.url).pathname).toBe('/api/enquiry');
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
    await expect(submit).toHaveCount(0);
    await expect(form.locator('input[name="name"]')).toBeDisabled();
  });

  test('"Send another enquiry" gives an empty, working form and sends nothing by itself', async ({ page }) => {
    const calls = await mockEndpoint(page, (route) => route.fulfill(OK));
    await open(page, '/contact');
    const form = page.locator('main form');
    await fillValid(form);
    await form.locator('button[type="submit"]').click();
    await expect(form.locator('[role="status"]')).toHaveText(SENT);
    await form.getByRole('button', { name: copy.sendAnother }).click();
    await expect(form.locator('[role="status"]')).toBeEmpty();
    await expect(form.locator('input[name="name"]')).toBeFocused();
    for (const name of ['name', 'organisation', 'email', 'phone', 'message', 'sector']) await expect(form.locator(`[name="${name}"]`)).toHaveValue('');
    await expect(form.locator('input[type="checkbox"]:checked')).toHaveCount(0);
    // Submitting the empty form is caught by validation.
    await form.locator('button[type="submit"]').click();
    await expect(form).toContainText('Please enter your name.');
    expect(calls).toHaveLength(1);
    await fillValid(form);
    await form.locator('textarea[name="message"]').fill('A second, different requirement.');
    await form.locator('button[type="submit"]').click();
    await expect(form.locator('[role="status"]')).toHaveText(SENT);
    expect(calls).toHaveLength(2);
    expect(JSON.parse(calls[1].body).message).toBe('A second, different requirement.');
  });

  for (const [width, height] of [[320, 700], [360, 740], [390, 844], [640, 900], [768, 1024], [1024, 768], [1440, 900]]) {
    test(`${width}x${height}: no state moves the page or the content below the form`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      let release;
      await mockEndpoint(page, async (route, n) => {
        if (n < 3) return route.fulfill(n === 1 ? refusal(429, 'rate_limited') : refusal(502, 'not_sent'));
        await new Promise((r) => {
          release = r;
        });
        return route.fulfill(OK);
      });
      await open(page, '/contact');
      const form = page.locator('main form');
      await fillValid(form);
      const submit = form.locator('button[type="submit"]');
      const status = form.locator('[role="status"]');
      await submit.scrollIntoViewIfNeeded();
      const place = () => page.evaluate(() => ({ scroll: Math.round(window.scrollY), form: document.querySelector('main form').offsetHeight, page: document.documentElement.scrollHeight }));
      await submit.focus();
      const before = await place();
      for (const message of [copy.limited, copy.failed]) {
        await page.keyboard.press('Enter');
        await expect(status).toHaveText(message);
        expect(await place()).toEqual(before);
      }
      await page.keyboard.press('Enter');
      await expect(submit).toHaveText(copy.sending);
      expect(await place()).toEqual(before);
      release();
      await expect(status).toHaveText(SENT);
      await page.waitForTimeout(1200);
      expect(await place()).toEqual(before);
      // The keyboard stays at the confirmation: the next Tab stop is its action.
      await page.keyboard.press('Tab');
      await expect(form.getByRole('button', { name: copy.sendAnother })).toBeFocused();
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    });
  }

  for (const reducedMotion of ['no-preference', 'reduce']) {
    test(`the check mark ${reducedMotion === 'reduce' ? 'is shown at once with reduced motion' : 'draws itself and ends complete'}`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion });
      await mockEndpoint(page, (route) => route.fulfill(OK));
      await open(page, '/contact');
      const form = page.locator('main form');
      await fillValid(form);
      await form.locator('button[type="submit"]').click();
      const check = form.locator('.enquiry-check');
      await expect(check).toBeVisible();
      const names = await form.locator('.enquiry-reveal, .enquiry-ring, .enquiry-check').evaluateAll((els) => els.map((el) => getComputedStyle(el).animationName));
      expect(names).toEqual(reducedMotion === 'reduce' ? ['none', 'none', 'none'] : ['enquiry-reveal', 'enquiry-draw', 'enquiry-draw']);
      await expect(check).toHaveCSS('stroke-dashoffset', '0px');
    });
  }

  for (const [name, reply] of [
    ['a Resend failure (HTTP 502)', (route) => route.fulfill(refusal(502, 'not_sent'))],
    ['missing settings on the server (HTTP 503)', (route) => route.fulfill(refusal(503, 'unavailable'))],
    ['a crash (HTTP 500, not JSON)', (route) => route.fulfill({ status: 500, body: 'error' })],
    ['a 200 that is only the web page', (route) => route.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html>' })],
    ['a network failure', (route) => route.abort('failed')],
  ]) {
    test(`failure on ${name}: an error message, the data kept, sending possible again`, async ({ page }) => {
      const calls = await mockEndpoint(page, (route, n) => (n === 1 ? reply(route) : route.fulfill(OK)));
      await open(page, '/contact');
      const form = page.locator('main form');
      await fillValid(form);
      const submit = form.locator('button[type="submit"]');
      await submit.click();
      const status = form.locator('[role="status"]');
      await expect(status).toHaveText(copy.failed);
      await expect(status).toHaveClass(/text-danger/);
      // Nothing pretends to have been sent, and the visitor's text is not lost.
      await expect(form).not.toContainText(copy.sentTitle);
      await expect(form.locator('input[name="name"]')).toHaveValue('QA Reviewer');
      await expect(form.locator('textarea[name="message"]')).toHaveValue('Automated test of the enquiry form, not a real enquiry.');
      await expect(submit).toBeEnabled();
      await expect(submit).toHaveText('Send enquiry');
      // A retry goes through.
      await submit.click();
      await expect(status).toHaveText(SENT);
      expect(calls).toHaveLength(2);
    });
  }

  test('the honeypot field blocks automated submissions without a request', async ({ page }) => {
    const calls = await mockEndpoint(page, (route) => route.fulfill(OK));
    await open(page, '/contact');
    const form = page.locator('main form');
    await fillValid(form);
    await form.locator('input[name="company_website"]').evaluate((el) => {
      el.value = 'https://spam.example';
    });
    await form.locator('button[type="submit"]').click();
    await page.waitForTimeout(400);
    expect(calls).toEqual([]);
    await expect(form).not.toContainText(copy.sentTitle);
  });

  test('a retry repeats the first attempt exactly when it may have gone out, and starts afresh when it did not', async ({ page }) => {
    const replies = [(route) => route.abort('failed'), (route) => route.fulfill(refusal(502, 'unconfirmed')), (route) => route.fulfill(refusal(502, 'not_sent')), (route) => route.fulfill(OK)];
    const calls = await mockEndpoint(page, (route, n) => replies[n - 1](route));
    await open(page, '/contact');
    const form = page.locator('main form');
    await fillValid(form);
    const submit = form.locator('button[type="submit"]');
    for (let n = 1; n <= 4; n += 1) {
      await submit.click();
      await expect.poll(() => calls.length).toBe(n);
      await expect(form.locator('[role="status"]')).toHaveText(n < 4 ? copy.failed : SENT);
    }
    const times = calls.map((c) => JSON.parse(c.body).submittedAt);
    expect(times[1]).toBe(times[0]);
    expect(times[2]).toBe(times[0]);
    expect(times[3]).not.toBe(times[0]);
  });

  test('two submits in the same instant send one request', async ({ page }) => {
    const calls = await mockEndpoint(page, (route) => route.fulfill(OK));
    await open(page, '/contact');
    const form = page.locator('main form');
    await fillValid(form);
    await form.evaluate((el) => {
      el.requestSubmit();
      el.requestSubmit();
    });
    await expect(form.locator('[role="status"]')).toHaveText(SENT);
    expect(calls).toHaveLength(1);
  });

  test('too many enquiries: the message says to wait, and the text is kept', async ({ page }) => {
    await mockEndpoint(page, (route) => route.fulfill(refusal(429, 'rate_limited')));
    await open(page, '/contact');
    const form = page.locator('main form');
    await fillValid(form);
    await form.locator('button[type="submit"]').click();
    await expect(form.locator('[role="status"]')).toHaveText(copy.limited);
    await expect(form.locator('input[name="email"]')).toHaveValue('qa@example.com');
  });

  for (const [width, height] of [[390, 844], [1440, 900]]) {
    test(`${width}x${height}: a visitor's enquiry reaches Resend through the real function`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      const sent = [];
      const realFetch = globalThis.fetch;
      // Only this Node process: the SDK's call to Resend is answered here.
      globalThis.fetch = async (url, init) => {
        sent.push({ url: String(url), body: JSON.parse(init.body) });
        return Response.json({ id: 'fake' });
      };
      try {
        const handler = createEnquiryHandler({
          env: { RESEND_API_KEY: 're_test_not_a_real_key', RESEND_FROM_EMAIL: 'sender@example.com', ENQUIRY_TO_EMAIL: 'team@example.com' },
        });
        await page.route(`**${ENQUIRY_ENDPOINT}`, async (route) => {
          const req = route.request();
          const headers = { ...(await req.allHeaders()), host: new URL(req.url()).host };
          const clean = Object.entries(headers).filter(([name]) => !name.startsWith(':'));
          const res = await handler(new Request(req.url(), { method: 'POST', headers: clean, body: req.postData() }));
          await route.fulfill({ status: res.status, contentType: 'application/json', body: await res.text() });
        });
        await open(page, '/contact');
        const form = page.locator('main form');
        await fillValid(form);
        await form.locator('button[type="submit"]').click();
        await expect(form.locator('[role="status"]')).toHaveText(SENT);
        expect(sent).toHaveLength(1);
        expect(sent[0].url).toBe('https://api.resend.com/emails');
        expect(sent[0].body).toMatchObject({ to: ['team@example.com'], reply_to: 'qa@example.com' });
        for (const part of ['QA Reviewer', 'Test organisation', 'Healthcare', 'CCTV surveillance, Access control']) expect(sent[0].body.text).toContain(part);
        expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
      } finally {
        globalThis.fetch = realFetch;
      }
    });
  }
});
