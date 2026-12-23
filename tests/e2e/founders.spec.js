// Founder names (client correction): exactly "Heena Khan" and "Rahul Jadhav" in
// every rendered place (text, alt text, labels, metadata, JSON-LD), Heena first,
// roles kept separate, the earlier spellings nowhere on a page, and old
// /leadership#… links still landing on the right founder.
import { test, expect } from '@playwright/test';
import { ROUTES, open } from './helpers.js';

const NAMES = ['Heena Khan', 'Rahul Jadhav'];
const IDS = ['heena-khan', 'rahul-jadhav'];
// The earlier spellings (and fragments of them) must never be rendered.
const OLD = /\b(?:hina|asif|suresh)\b|heena-asif|rahul-suresh/i;

/** Everything a visitor, a screen reader or a crawler can read, plus ids and link targets. */
function readable() {
  const attrs = [];
  for (const el of document.querySelectorAll('*')) {
    for (const name of ['alt', 'aria-label', 'title', 'href', 'id', 'content', 'aria-describedby', 'aria-labelledby', 'data-photo']) {
      const v = el.getAttribute(name);
      if (v) attrs.push(v);
    }
  }
  const jsonld = [...document.querySelectorAll('script[type="application/ld+json"]')].map((s) => s.textContent);
  return [document.title, location.href, document.body.innerText, document.body.textContent, ...attrs, ...jsonld].join('\n');
}

test.describe('founder names', () => {
  for (const route of ROUTES) {
    test(`no earlier spelling anywhere on ${route.path}`, async ({ page }) => {
      await open(page, route.path);
      const text = await page.evaluate(readable);
      const hit = text.match(OLD);
      expect(hit, hit ? `found "${hit[0]}" near "…${text.slice(Math.max(0, hit.index - 50), hit.index + 50).replace(/\s+/g, ' ')}…"` : '').toBeNull();
    });
  }

  // Final round (client brief): the founders section is removed from Home; the founders are
  // presented on Leadership (and named in About and the JSON-LD).
  test('Home: no founders section, no portraits, no founder names in the page body', async ({ page }) => {
    await open(page, '/');
    await expect(page.locator('#leadership-title, main section[aria-labelledby="leadership-title"]')).toHaveCount(0);
    await expect(page.locator('main [data-portrait], main img[alt^="Portrait of"]')).toHaveCount(0);
    const body = await page.locator('main').innerText();
    for (const name of NAMES) expect(body, `"${name}" not on Home`).not.toContain(name);
  });

  test('Home JSON-LD lists the founders as Persons, Heena first', async ({ page }) => {
    await open(page, '/');
    const data = await page.evaluate(() => [...document.querySelectorAll('script[type="application/ld+json"]')].map((s) => JSON.parse(s.textContent)));
    const org = data.find((d) => d['@type'] === 'Organization');
    expect(org.founder).toEqual(NAMES.map((name) => ({ '@type': 'Person', name })));
  });

  test('About: the company background and the Directors row use the display names', async ({ page }) => {
    await open(page, '/about');
    await expect(page.locator('main')).toContainText('The company was founded by Heena Khan and Rahul Jadhav.');
    const row = page.locator('main dl div', { has: page.getByText('Directors', { exact: true }) });
    await expect(row.locator('dd')).toHaveText('Heena Khan and Rahul Jadhav');
  });

  test('Leadership: names, order, alt text, index links and the page description', async ({ page }) => {
    await open(page, '/leadership');
    const articles = page.locator('main article[id]');
    await expect(articles).toHaveCount(2);
    expect(await articles.evaluateAll((els) => els.map((el) => el.id))).toEqual(IDS);
    for (let i = 0; i < 2; i += 1) {
      const a = articles.nth(i);
      await expect(a.getByRole('heading', { level: 2 })).toHaveAccessibleName(NAMES[i]);
      await expect(a.locator('img')).toHaveAttribute('alt', `Portrait of ${NAMES[i]}, Founder and Director of InnoVigil Technologies`);
      await expect(a.locator('dd').first()).toHaveText('Founder & Director');
      // Final round: the opening paragraph is shown; the rest of the biography (verbatim) opens on demand.
      const more = a.getByRole('button', { name: `Full biography of ${NAMES[i]}` });
      await expect(more).toHaveAttribute('aria-expanded', 'false');
    }
    await expect(page.locator('meta[name="description"]')).toHaveAttribute(
      'content',
      'Meet the founders and directors of InnoVigil Technologies, Heena Khan and Rahul Jadhav, and the experience each of them brings to the company.',
    );
  });

  test.describe('phone 390x844', () => {
    test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    test('founder names stay on one line on Leadership', async ({ page }) => {
      for (const path of ['/leadership']) {
        await open(page, path);
        const lines = await page.evaluate((names) => {
          const out = [];
          for (const el of document.querySelectorAll('main figcaption p, main article h2, main [aria-label="Founders"] a > span')) {
            const text = el.textContent.replace(/\s+/g, ' ').trim();
            if (!names.includes(text)) continue;
            // Line boxes of the text itself (block wrappers such as the heading mask have their own boxes).
            const tops = new Set();
            const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
            for (let n = walker.nextNode(); n; n = walker.nextNode()) {
              if (!n.textContent.trim()) continue;
              const range = document.createRange();
              range.selectNodeContents(n);
              for (const r of range.getClientRects()) if (r.width > 1) tops.add(Math.round(r.top));
            }
            out.push({ text, lines: tops.size });
          }
          return out;
        }, NAMES);
        expect(lines.length, `${path}: founder names found`).toBeGreaterThanOrEqual(2);
        for (const l of lines) expect(l.lines, `${path}: "${l.text}" on one line`).toBe(1);
      }
    });
  });

  for (const [old, current, name] of [
    ['hina-khan', 'heena-khan', 'Heena Khan'],
    ['heena-asif-khan', 'heena-khan', 'Heena Khan'],
    ['rahul-suresh-jadhav', 'rahul-jadhav', 'Rahul Jadhav'],
  ]) {
    test(`old link /leadership#${old} lands on ${name} and shows the current fragment`, async ({ page }) => {
      await open(page, `/leadership#${old}`);
      await expect(page).toHaveURL(new RegExp(`#${current}$`));
      const article = page.locator(`main article#${current}`);
      await expect(article).toBeInViewport({ timeout: 8_000 });
      await expect(article.getByRole('heading', { level: 2 })).toHaveAccessibleName(name);
      // The old id is not rendered anywhere.
      await expect(page.locator(`[id="${old}"]`)).toHaveCount(0);
    });
  }
});
