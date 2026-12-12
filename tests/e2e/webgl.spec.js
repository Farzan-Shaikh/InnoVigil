// WebGL stage with ?webgl=force on SwiftShader (software GL). Runs in the `webgl`
// project (playwright.config.js): after the main project, one test at a time,
// with the full SwiftShader flag set. Static-stage checks are in stage.spec.js.
import { test, expect } from '@playwright/test';
import sharp from 'sharp';
import { HANDOVER_LIMIT_MS, STARTUP_OVERLAY, attachJson, installIntroProbe, open, readIntroProbe, trackErrors } from './helpers.js';

const HERO_SLOT = 'main section[aria-labelledby="hero-title"] figure > div.aspect-square';

/** Luma statistics of a PNG buffer. */
async function lumaStats(png) {
  const { data, info } = await sharp(png).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  let bright = 0;
  let sum = 0;
  let sumSq = 0;
  const n = info.width * info.height;
  for (let i = 0; i < data.length; i += 3) {
    const l = 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
    sum += l;
    sumSq += l * l;
    if (l > 110) bright += 1;
  }
  const mean = sum / n;
  return {
    width: info.width,
    height: info.height,
    meanLuma: +mean.toFixed(1),
    stdevLuma: +Math.sqrt(Math.max(0, sumSq / n - mean * mean)).toFixed(1),
    brightFraction: +(bright / n).toFixed(4),
  };
}

for (const vp of [
  { name: 'desktop 1440x900', viewport: { width: 1440, height: 900 } },
  { name: 'phone 390x844', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
]) {
  test.describe(vp.name, () => {
    test.use({ viewport: vp.viewport, isMobile: Boolean(vp.isMobile), hasTouch: Boolean(vp.hasTouch) });

    test('?webgl=force mounts one canvas and renders the camera into the hero slot', async ({ page }, testInfo) => {
      const errors = trackErrors(page);
      await open(page, '/', { intro: '0', webgl: 'force' });
      const host = page.locator('[data-stage="webgl"]');
      await expect(host).toHaveCount(1, { timeout: 20_000 });
      await expect(page.locator('[data-stage="static"]')).toHaveCount(0);
      const canvas = host.locator('canvas');
      await expect(canvas).toHaveCount(1, { timeout: 20_000 });
      await expect(page.locator('canvas')).toHaveCount(1); // one shared context, no second canvas
      const size = await canvas.evaluate((c) => ({ w: c.width, h: c.height, cssW: c.clientWidth, cssH: c.clientHeight }));
      expect(size.w).toBeGreaterThan(0);
      expect(size.h).toBeGreaterThan(0);

      // SwiftShader needs time for shaders, the environment map and the GLB.
      await page.waitForTimeout(6_000);
      // The pre-rendered still covers the slot while the stage loads, then fades
      // out (and turns decorative) once the live model is drawing.
      const still = page.locator(`${HERO_SLOT} img`);
      await expect.poll(() => still.evaluate((img) => getComputedStyle(img).opacity), { message: 'still faded out while WebGL is live' }).toBe('0');
      await expect(still).toHaveAttribute('alt', '');

      // Hide the DOM so only the canvas is captured, then measure the hero-slot region.
      await page.addStyleTag({ content: 'main, header, footer { visibility: hidden !important; }' });
      await page.waitForTimeout(400);
      const box = await page.locator(HERO_SLOT).boundingBox();
      const png = await page.screenshot({ clip: box });
      await testInfo.attach('hero-slot-canvas.png', { body: png, contentType: 'image/png' });
      const stats = { ...(await lumaStats(png)), canvas: size, slot: box };
      await attachJson(testInfo, 'hero-slot-stats.json', stats);
      testInfo.annotations.push({ type: 'hero-slot', description: JSON.stringify(stats) });
      // A blank (charcoal) region has stdev ~0; the titanium body adds light-grey pixels.
      expect(stats.stdevLuma, 'hero slot is not a flat colour').toBeGreaterThan(8);
      expect(stats.brightFraction, 'bright pixels from the camera body').toBeGreaterThan(0.01);
      expect(errors, errors.join('\n')).toEqual([]);
    });
  });
}

test('startup with the WebGL stage (?intro=1&webgl=force) still hands over within 6 s', async ({ page }, testInfo) => {
  await page.addInitScript(installIntroProbe);
  await page.goto('/?intro=1&webgl=force', { waitUntil: 'commit' });
  // Wait on the in-page probe (not a locator poll) so a slow first frame cannot hide a short-lived overlay.
  await page.waitForFunction(() => window.__intro?.overlayAt !== null, null, { timeout: 20_000, polling: 100 });
  await expect(page.locator('[data-stage="webgl"]')).toBeAttached({ timeout: 15_000 });
  await expect(page.locator('html')).not.toHaveAttribute('data-intro', /.*/, { timeout: 15_000 });
  const t = await readIntroProbe(page);
  await attachJson(testInfo, 'startup-timing-webgl.json', t);
  testInfo.annotations.push({ type: 'timing', description: `webgl: overlay ${Math.round(t.overlayAt)} ms, hand-over ${Math.round(t.handoverAt)} ms` });
  expect(t.handoverAt, `hand-over within ${HANDOVER_LIMIT_MS} ms`).toBeLessThanOrEqual(HANDOVER_LIMIT_MS);
  await expect(page.locator(STARTUP_OVERLAY)).toHaveCount(0, { timeout: 8_000 });
});
