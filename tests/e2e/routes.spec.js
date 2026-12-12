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

      if (route.slug === '404') {
        await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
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
