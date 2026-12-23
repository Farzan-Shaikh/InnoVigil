// Unverified claims from the draft company profile must never be published.
import { test, expect } from '@playwright/test';
import { ROUTES, open } from './helpers.js';

const FORBIDDEN = [
  ['Zicom', /\bzicom\b/i],
  ['Infinova', /\binfinova\b/i],
  ['Matrix', /\bmatrix\b/i],
  ['Sparsh', /\bsparsh\b/i],
  ['Honeywell', /\bhoneywell\b/i],
  ['AT&T', /\bAT\s*&\s*T\b/i],
  ['Ravel', /\bravel\b/i],
  ['Securitron', /\bsecuritron\b/i],
  ['Dahua', /\bdahua\b/i],
  ['Creative Newtech', /\bcreative\s+newtech\b/i],
  ['Grihum', /\bgrihum\b/i],
  ['Indian Navy', /\bindian\s+navy\b/i],
  ['Mahindra', /\bmahindra\b/i],
  ['Agnelo', /\bagnelo\b/i],
  ['Presidential University', /\bpresidential\s+university\b/i],
  ['ISO 9001', /\biso\s*9001\b/i],
  ['ISO 27001', /\biso\s*27001\b/i],
  ['pan-India', /\bpan[\s-]*india\b/i],
  ['testimonial', /\btestimonials?\b/i],
  ['trusted by', /\btrusted\s+by\b/i],
  ['our clients', /\bour\s+clients\b/i],
];

/** Everything a visitor or crawler can read: rendered text, hidden text, metadata. */
async function allText(page) {
  return page.evaluate(() => {
    const meta = [...document.querySelectorAll('meta[content]')].map((m) => m.content).join('\n');
    const alts = [...document.querySelectorAll('[alt], [aria-label], [title]')]
      .map((el) => [el.getAttribute('alt'), el.getAttribute('aria-label'), el.getAttribute('title')].filter(Boolean).join(' '))
      .join('\n');
    return [document.title, meta, alts, document.body.innerText, document.body.textContent].join('\n');
  });
}

for (const route of ROUTES) {
  test(`no unverified claims on ${route.path}`, async ({ page }) => {
    await open(page, route.path);
    // The partner names are client-confirmed for the partners section on Home, and only there.
    await page.evaluate(() => document.querySelector('[data-section="technology-partners"]')?.remove());
    // textContent also covers collapsed accordion panels, sr-only text and JSON-LD.
    const text = await allText(page);
    const hits = FORBIDDEN.filter(([, re]) => re.test(text)).map(([name, re]) => {
      const m = text.match(re);
      const i = m.index;
      return `${name}: "…${text.slice(Math.max(0, i - 40), i + 40).replace(/\s+/g, ' ')}…"`;
    });
    expect(hits, hits.join('\n')).toEqual([]);
  });
}

test('mobile menu text has no unverified claims either', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  await open(page, '/');
  await page.locator('button[aria-controls="mobile-menu"]').click();
  await expect(page.locator('#mobile-menu')).toBeVisible();
  const text = await page.locator('#mobile-menu').innerText();
  for (const [name, re] of FORBIDDEN) expect(re.test(text), name).toBe(false);
  await context.close();
});

// Final round (client brief): the "illustrative" disclaimer and similar explanatory copy are
// removed from the site; licensing records stay in docs/PHOTO_CREDITS.md.
test('no illustrative disclaimer or similar explanatory copy on any route', async ({ page }) => {
  for (const route of ROUTES) {
    await open(page, route.path);
    const text = await allText(page);
    for (const re of [/\billustrative\b/i, /do not show InnoVigil projects/i]) {
      const m = text.match(re);
      expect(m, `${route.path}: "${m ? text.slice(Math.max(0, m.index - 40), m.index + 60).replace(/\s+/g, ' ') : ''}"`).toBeNull();
    }
  }
});

test('home hero has no caption; the camera still is described plainly', async ({ page }) => {
  await open(page, '/');
  const hero = page.locator('main section[aria-labelledby="hero-title"]');
  await expect(hero.locator('figcaption')).toHaveCount(0);
  await expect(hero.locator('figure img')).toHaveAttribute('alt', 'CCTV security camera');
});

test('credibility sections stay unpublished: no brand or project section renders', async ({ page }) => {
  for (const path of ['/', '/about']) {
    await open(page, path);
    await expect(page.locator('[data-section="brand-portfolio"], [data-section="project-experience"]'), path).toHaveCount(0);
  }
});

test('the development preview route is not part of the production build', async ({ page }) => {
  await open(page, '/__preview/credibility');
  expect(await page.evaluate(() => document.querySelector('main h1')?.querySelector('.sr-only')?.textContent)).toBe('Page not found.');
  await expect(page.locator('main')).not.toContainText(/fixture/i);
});
