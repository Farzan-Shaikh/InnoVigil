// Resilience and accessibility fixes from the independent review.
import { test, expect } from '@playwright/test';
import { open } from './helpers.js';

test('a route chunk that fails to download shows a recovery panel and keeps the header', async ({ page }) => {
  // Block the About chunk for the whole test, including the one automatic reload.
  await page.route(/\/assets\/About-[^/]*\.js$/, (route) => route.abort());
  await open(page, '/');
  await page.locator('header nav a[href="/about"]').click();
  await expect(page.locator('#route-error-title')).toBeVisible({ timeout: 15_000 });
  await expect(page.locator('header nav a[href="/solutions"]')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Reload page' })).toBeVisible();
});

test('the camera model failing to load keeps the WebGL stage and shows the still', async ({ page }) => {
  await page.route('**/models/innovigil-camera.glb', (route) => route.abort());
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await open(page, '/', { webgl: 'force' });
  await expect(page.locator('[data-stage="webgl"] canvas')).toHaveCount(1, { timeout: 20_000 });
  const still = page.locator('section[aria-labelledby="hero-title"] figure img');
  await page.waitForTimeout(4_000);
  await expect(page.locator('[data-stage="webgl"]')).toHaveCount(1); // the stage was not abandoned
  expect(await still.evaluate((img) => getComputedStyle(img).opacity)).toBe('1');
  await expect(still).toHaveAttribute('alt', 'CCTV security camera');
  expect(errors, errors.join('\n')).toEqual([]);
});

test('browser back restores the scroll position of the previous page', async ({ page }) => {
  await open(page, '/');
  await page.mouse.wheel(0, 1400);
  await expect.poll(() => page.evaluate(() => window.scrollY), { timeout: 5_000 }).toBeGreaterThan(1000);
  await page.waitForTimeout(1_200); // let Lenis settle
  const before = await page.evaluate(() => Math.round(window.scrollY));
  // The header may be hidden after scrolling down; click through the DOM.
  await page.evaluate(() => document.querySelector('header nav a[href="/about"]').click());
  await page.waitForURL('**/about');
  await expect(page.locator('main h1')).toContainText(/vigilance/i, { timeout: 10_000 });
  await page.waitForTimeout(1_800);
  await page.goBack();
  await page.waitForURL((url) => url.pathname === '/');
  await expect.poll(() => page.evaluate(() => Math.round(window.scrollY)), { timeout: 6_000 }).toBeGreaterThan(before - 120);
});

test('during the startup sequence the hidden page is inert and Escape skips it', async ({ page }) => {
  await page.goto('/?intro=1');
  await expect(page.locator('html')).toHaveAttribute('data-intro', 'playing');
  await expect(page.getByRole('status').first()).toBeVisible();
  await expect.poll(() => page.evaluate(() => document.getElementById('main')?.inert)).toBe(true);
  await page.waitForTimeout(250); // the Escape listener is attached after mount
  await page.keyboard.press('Tab');
  expect(await page.evaluate(() => Boolean(document.activeElement?.closest('#main, footer')))).toBe(false);
  const t0 = Date.now();
  await page.keyboard.press('Escape');
  await expect(page.locator('html')).not.toHaveAttribute('data-intro', 'playing', { timeout: 2_000 });
  expect(Date.now() - t0).toBeLessThan(2_000);
  expect(await page.evaluate(() => document.getElementById('main').inert)).toBe(false);
});

test('a focused header link brings the hidden header back', async ({ page }) => {
  await open(page, '/');
  await page.mouse.wheel(0, 1600);
  await expect(page.locator('header')).toHaveAttribute('data-hidden', 'true', { timeout: 5_000 });
  await page.locator('header nav a[href="/contact"]').focus();
  await expect(page.locator('header')).toHaveAttribute('data-hidden', 'false');
});

test.describe('mobile menu (390x844)', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  test('the mobile menu has its own close button and makes the page behind inert', async ({ page }) => {
    await open(page, '/');
    await page.locator('button[aria-controls="mobile-menu"]').click();
    const dialog = page.locator('#mobile-menu');
    await expect(dialog).toBeVisible();
    expect(await page.evaluate(() => document.getElementById('main').inert)).toBe(true);
    await dialog.getByRole('button', { name: /close menu/i }).click();
    await expect(dialog).toBeHidden();
    expect(await page.evaluate(() => document.getElementById('main').inert)).toBe(false);
  });
});
