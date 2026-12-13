// Every route renders its own document metadata, landmarks and a single h1, without errors.
import { test, expect } from '@playwright/test';
import { ROUTES, open, h1Text, trackErrors } from './helpers.js';

for (const route of ROUTES) {
  test.describe(`route ${route.path}`, () => {
    test('loads with landmarks, one h1, route title and description, no errors', async ({ page }) => {
      const errors = trackErrors(page);
      const response = await open(page, route.path);
      expect(response.status(), 'HTTP status (SPA fallback serves 200 for unknown paths)').toBe(200);

      await expect(page.locator('h1')).toHaveCount(1);
      expect(await h1Text(page)).toBe(route.h1);

      await expect(page).toHaveTitle(route.title);
      const descriptions = await page.locator('meta[name="description"]').evaluateAll((els) => els.map((m) => m.content));
      expect(descriptions.length, 'at least one meta description').toBeGreaterThan(0);
      expect(
        descriptions.some((d) => route.description.test(d)),
        `route-specific description present (found: ${JSON.stringify(descriptions)})`,
      ).toBe(true);

      const skip = page.locator('a.skip-link[href="#main"]');
      await expect(skip).toHaveCount(1);
      await expect(skip).toHaveText(/skip to content/i);
      await expect(page.locator('header nav[aria-label="Primary"]')).toHaveCount(1);
      await expect(page.locator('main#main')).toHaveCount(1);
      await expect(page.locator('footer')).toHaveCount(1);
      await expect(page.locator('footer')).toBeVisible();

      // Indexing follows the build (vite.config.js): robots.txt and the robots meta must agree.
      const robotsTxt = await (await page.request.get('/robots.txt')).text();
      const indexingOff = /^Disallow:\s*\/\s*$/m.test(robotsTxt);
      const robotsMeta = page.locator('meta[name="robots"]');
      if (route.slug === '404' || indexingOff) {
        await expect(robotsMeta).toHaveCount(1);
        await expect(robotsMeta).toHaveAttribute('content', indexingOff ? /noindex,\s*nofollow/ : /noindex/);
      } else {
        await expect(robotsMeta).toHaveCount(0);
      }

      // Let lazy chunks, the stage and timers run before judging errors.
      await page.waitForTimeout(800);
      expect(errors, errors.join('\n')).toEqual([]);
    });

    /*
     * DEF-01: index.html ships a static <title> and <meta name="description">;
     * React 19 hoists the per-route ones next to them instead of replacing them.
     * The result is two descriptions, and the generic one from index.html comes
     * first in document order on every route (crawlers usually read the first).
     */
    test('document has exactly one meta description and one <title> in <head>', async ({ page }) => {
      await open(page, route.path);
      const head = await page.evaluate(() => ({
        titles: [...document.head.querySelectorAll('title')].map((t) => t.textContent),
        descriptions: [...document.head.querySelectorAll('meta[name="description"]')].map((m) => m.content),
      }));
      expect(head.titles, 'head <title> elements').toHaveLength(1);
      expect(head.descriptions, 'meta descriptions').toHaveLength(1);
      expect(head.descriptions[0]).toMatch(route.description);
    });
  });
}

test('robots.txt and sitemap.xml follow the indexing switch (VITE_ALLOW_INDEXING)', async ({ request }) => {
  const robots = await request.get('/robots.txt');
  expect(robots.status()).toBe(200);
  const text = await robots.text();
  const off = /^Disallow:\s*\/\s*$/m.test(text);
  const sitemap = await request.get('/sitemap.xml');
  const sitemapIsXml = /xml/.test(sitemap.headers()['content-type'] || '') && (await sitemap.text()).includes('<urlset');
  if (off) {
    // Default build: nothing is indexable and no sitemap is advertised.
    expect(text).not.toMatch(/^Sitemap:/m);
    expect(sitemapIsXml).toBe(false);
  } else {
    expect(text).toMatch(/^Allow:\s*\/\s*$/m);
    if (/^Sitemap:/m.test(text)) expect(sitemapIsXml).toBe(true);
  }
});
