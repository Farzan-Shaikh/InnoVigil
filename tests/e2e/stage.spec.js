// Stage selection without ?webgl=force: headless Chromium only offers SwiftShader,
// which the app treats as "no hardware WebGL", so the static stage must be used.
import { test, expect } from '@playwright/test';
import { open, trackErrors } from './helpers.js';

const HERO_SLOT = 'main section[aria-labelledby="hero-title"] figure > div.aspect-square';

test('default headless (SwiftShader) gets the static stage and the pre-rendered camera still', async ({ page }) => {
  const errors = trackErrors(page);
  await open(page, '/');
  await expect(page.locator('[data-stage="static"]')).toHaveCount(1);
  await expect(page.locator('[data-stage="webgl"]')).toHaveCount(0);
  await expect(page.locator('canvas')).toHaveCount(0);
  // Navy-metal CSS orbs at the WebGL hero layout (src/three/CssOrbs.jsx).
  await expect(page.locator('[data-stage="static"] span.rounded-full')).toHaveCount(3);
  const img = page.locator(`${HERO_SLOT} img`);
  await expect(img).toHaveCount(1);
  await expect.poll(() => img.evaluate((el) => el.complete && el.naturalWidth), { timeout: 10_000 }).toBeGreaterThan(0);
  const src = await img.evaluate((el) => el.currentSrc);
  // camera-fallback.webp / -600 (Phase 1 names) or -1600 / -800 (supersampled set).
  expect(src).toMatch(/\/images\/camera-fallback(-\d+)?\.webp$/);
  await expect(img).toHaveAttribute('alt', /CCTV camera/i);
  expect(errors, errors.join('\n')).toEqual([]);
});

test('?webgl=off forces the static stage', async ({ page }) => {
  await open(page, '/', { intro: '0', webgl: 'off' });
  await expect(page.locator('[data-stage="static"]')).toHaveCount(1);
  await expect(page.locator('[data-stage="webgl"]')).toHaveCount(0);
  await expect.poll(() => page.locator(`${HERO_SLOT} img`).evaluate((el) => el.complete && el.naturalWidth)).toBeGreaterThan(0);
});

test.describe('phone 390x844', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  test('static stage still shows the camera still in the hero slot', async ({ page }) => {
    await open(page, '/');
    await expect(page.locator('[data-stage="static"]')).toHaveCount(1);
    await expect.poll(() => page.locator(`${HERO_SLOT} img`).evaluate((el) => el.complete && el.naturalWidth)).toBeGreaterThan(0);
  });
});
