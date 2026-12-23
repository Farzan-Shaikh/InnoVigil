// Stage selection without ?webgl=force: headless Chromium only offers SwiftShader,
// which the app treats as "no hardware WebGL", so the static stage must be used.
import { test, expect } from '@playwright/test';
import { open, trackErrors } from './helpers.js';

const HERO_SLOT = 'main section[aria-labelledby="hero-title"] [data-camera-slot="home-hero"]';

test('default headless (SwiftShader) gets the static stage and the pre-rendered camera still', async ({ page }) => {
  const errors = trackErrors(page);
  await open(page, '/');
  await expect(page.locator('[data-stage="static"]')).toHaveCount(1);
  await expect(page.locator('[data-stage="webgl"]')).toHaveCount(0);
  // The partner section's own 2D canvas is not part of the stage.
  await expect(page.locator('canvas:not(.lens-canvas)')).toHaveCount(0);
  // Navy-metal CSS orbs at the WebGL hero layout (src/three/CssOrbs.jsx): the
  // desktop hero preset has two orbs, low in the corners (src/three/orbPresets.js).
  await expect(page.locator('[data-stage="static"] span.rounded-full')).toHaveCount(2);
  const img = page.locator(`${HERO_SLOT} img`);
  await expect(img).toHaveCount(1);
  await expect.poll(() => img.evaluate((el) => el.complete && el.naturalWidth), { timeout: 10_000 }).toBeGreaterThan(0);
  const src = await img.evaluate((el) => el.currentSrc);
  // The hero's own still (src/three/cameraStills.js): 3:2, rendered at the slot's framing.
  expect(src).toMatch(/\/images\/camera-fallback-hero-\d+\.webp$/);
  const natural = await img.evaluate((el) => el.naturalWidth / el.naturalHeight);
  expect(natural).toBeCloseTo(1.5, 2);
  await expect(img).toHaveAttribute('alt', 'CCTV security camera');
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
    const img = page.locator(`${HERO_SLOT} img`);
    await expect.poll(() => img.evaluate((el) => el.complete && el.naturalWidth)).toBeGreaterThan(0);
    // Phones get the still rendered with the phone pose (the anchor's `mobile` options).
    expect(await img.evaluate((el) => el.currentSrc)).toMatch(/\/images\/camera-fallback-hero-phone-\d+\.webp$/);
    // Phone hero preset: one orb, low in the corner, nothing behind the camera or the copy.
    await expect(page.locator('[data-stage="static"] span.rounded-full')).toHaveCount(1);
  });
});
