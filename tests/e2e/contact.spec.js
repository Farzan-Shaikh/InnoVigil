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

/*
 * Phase-1 dropdown bug: the document is `color-scheme: dark`, so desktop
 * Chromium drew the <select> popup with a dark scheme behind the dark option
 * text inherited from the light form. Light sections now declare
 * `color-scheme: light` and options carry explicit colours (src/styles/index.css).
 */
function selectFacts(select) {
  const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const parse = (c) => {
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillStyle = '#000';
    ctx.fillStyle = c;
    ctx.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
    return { r, g, b, a: a / 255 };
  };
  const lum = ({ r, g, b }) => {
    const ch = (v) => {
      const s = v / 255;
      return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(b);
  };
  const ratio = (a, b) => {
    const [l1, l2] = [lum(a), lum(b)].sort((x, y) => y - x);
    return (l1 + 0.05) / (l2 + 0.05);
  };
  // What the UA paints behind an option with a transparent background: the
  // `Canvas` system colour of the select's colour scheme.
  const canvasFor = (scheme) => {
    const probe = document.createElement('div');
    probe.style.cssText = `color-scheme:${scheme};background:Canvas;position:absolute;width:1px;height:1px`;
    document.body.appendChild(probe);
    const c = getComputedStyle(probe).backgroundColor;
    probe.remove();
    return c;
  };
  const scheme = getComputedStyle(select).colorScheme;
  const options = [...select.options].map((o) => {
    const cs = getComputedStyle(o);
    const bgRaw = parse(cs.backgroundColor);
    const bg = bgRaw.a > 0 ? bgRaw : parse(canvasFor(scheme.includes('dark') ? 'dark' : 'light'));
    return { text: o.textContent, color: cs.color, background: cs.backgroundColor, ratio: +ratio(parse(cs.color), bg).toFixed(2) };
  });
  const closed = getComputedStyle(select);
  return {
    scheme,
    sectionScheme: getComputedStyle(select.closest('[data-theme]')).colorScheme,
    closedRatio: +ratio(parse(closed.color), parse(closed.backgroundColor)).toFixed(2),
    options,
    // The Phase-1 situation, reproduced on a detached probe: dark scheme, transparent option, ink text.
    phase1Ratio: +ratio(parse(getComputedStyle(select.options[1]).color), parse(canvasFor('dark'))).toFixed(2),
  };
}

test.describe('enquiry form dropdown', () => {
  test('the sector select is drawn in a light colour scheme with readable options', async ({ page }) => {
    await open(page, '/contact');
    const select = page.locator('main form select[name="sector"]');
    await expect(select).toHaveCount(1);
    const facts = await select.evaluate(selectFacts);
    expect(facts.sectionScheme, 'light section declares color-scheme: light').toBe('light');
    expect(facts.scheme, 'computed color-scheme of the select').toBe('light');
    expect(facts.closedRatio, 'closed select text contrast').toBeGreaterThanOrEqual(4.5);
    expect(facts.options.length).toBeGreaterThan(10);
    for (const o of facts.options) expect(o.ratio, `option "${o.text}" ${o.color} on ${o.background}`).toBeGreaterThanOrEqual(4.5);
    // Documents the root cause: ink option text on a dark-scheme popup would be unreadable.
    expect(facts.phase1Ratio, 'ink on a dark-scheme Canvas (the Phase-1 bug)').toBeLessThan(2);
  });

  test('a sector can be chosen with the keyboard', async ({ page }) => {
    await open(page, '/contact');
    const select = page.locator('main form select[name="sector"]');
    await select.focus();
    await expect(select).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect.poll(() => select.inputValue()).not.toBe('');
    const first = await select.inputValue();
    await page.keyboard.press('ArrowDown');
    await expect.poll(() => select.inputValue()).not.toBe(first);
    // Typing a sector's first letters selects it.
    await page.keyboard.type('Health');
    await expect.poll(() => select.inputValue()).toBe('healthcare');
  });
});

test('the contact page has no clock or local-time display', async ({ page }) => {
  await open(page, '/contact');
  const text = await page.locator('main').innerText();
  expect(text).not.toMatch(/\b\d{1,2}:\d{2}\b/);
  expect(text).not.toMatch(/local time/i);
  expect(text).not.toMatch(/\bIST\b/);
});

test('no mailto: or tel: links on any route (contact details not yet supplied)', async ({ page }) => {
  for (const route of ROUTES) {
    await open(page, route.path);
    await expect(page.locator('a[href^="mailto:"], a[href^="tel:"]'), route.path).toHaveCount(0);
  }
});
