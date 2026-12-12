// Contact page: registered office, map link, no invented contact channels, honest enquiry form.
import { test, expect } from '@playwright/test';
import { company } from '../../src/content/company.js';
import { contactPage } from '../../src/content/pages.js';
import { ROUTES, open } from './helpers.js';

test.describe('contact page', () => {
  test('registered office address lines are shown', async ({ page }) => {
    await open(page, '/contact');
    const address = page.locator('main address');
    await expect(address).toHaveCount(1);
    await expect(address).toContainText(company.legalName);
    for (const line of company.registeredOffice.lines) await expect(address).toContainText(line);
  });

  test('map links go to Google Maps in a new tab with rel=noopener', async ({ page }) => {
    await open(page, '/contact');
    const links = page.locator('a[href*="google.com/maps"]');
    expect(await links.count(), 'main + footer map links').toBeGreaterThanOrEqual(2);
    for (const link of await links.all()) {
      await expect(link).toHaveAttribute('href', /^https:\/\/www\.google\.com\/maps\//);
      await expect(link).toHaveAttribute('target', '_blank');
      await expect(link).toHaveAttribute('rel', /\bnoopener\b/);
      await expect(link).toContainText(/opens in a new tab/i); // sr-only hint
    }
    const href = await page.locator('main a[href*="google.com/maps"]').getAttribute('href');
    expect(decodeURIComponent(href)).toContain('Kalyan Bhuvan');
  });

  test('email and telephone are not invented: a pending note is shown instead', async ({ page }) => {
    await open(page, '/contact');
    await expect(page.locator('main')).toContainText(contactPage.channels.pending);
  });

  test('enquiry form is disabled and explains why (no VITE_ENQUIRY_ENDPOINT)', async ({ page }) => {
    await open(page, '/contact');
    const form = page.locator('main form');
    await expect(form).toHaveCount(1);
    const submit = form.locator('button[type="submit"]');
    await expect(submit).toBeDisabled();
    await expect(submit).toHaveAttribute('aria-disabled', 'true');
    const status = form.locator('[role="status"]');
    await expect(status).toHaveText(contactPage.form.notConfigured);
    // The form references its status message.
    const describedBy = await form.getAttribute('aria-describedby');
    expect(await status.getAttribute('id')).toBe(describedBy);

    // Submitting by keyboard sends nothing.
    const posts = [];
    page.on('request', (r) => r.method() === 'POST' && posts.push(r.url()));
    await form.locator('input[name="name"]').fill('QA Test');
    await form.locator('input[name="email"]').fill('qa@example.com');
    await form.locator('textarea[name="message"]').fill('Testing the enquiry form, please ignore.');
    await form.locator('input[name="email"]').press('Enter');
    await page.waitForTimeout(500);
    expect(posts).toEqual([]);
    await expect(status).toHaveText(contactPage.form.notConfigured);
  });

  test('every form control has an associated label', async ({ page }) => {
    await open(page, '/contact');
    const report = await page.locator('main form').evaluate((form) =>
      [...form.querySelectorAll('input, select, textarea')].map((el) => ({
        name: el.name || el.type,
        labels: el.labels ? [...el.labels].map((l) => l.textContent.replace(/\s+/g, ' ').trim()) : [],
        describedByOk: (el.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean).every((id) => document.getElementById(id)),
      })),
    );
    expect(report.length).toBeGreaterThan(5);
    for (const c of report) {
      expect(c.labels.length, `label for ${c.name}`).toBeGreaterThan(0);
      expect(c.labels.join(' ').length, `label text for ${c.name}`).toBeGreaterThan(1);
      expect(c.describedByOk, `aria-describedby targets exist for ${c.name}`).toBe(true);
    }
  });
});

test('no mailto: or tel: links on any route (contact details not yet supplied)', async ({ page }) => {
  for (const route of ROUTES) {
    await open(page, route.path);
    await expect(page.locator('a[href^="mailto:"], a[href^="tel:"]'), route.path).toHaveCount(0);
  }
});
