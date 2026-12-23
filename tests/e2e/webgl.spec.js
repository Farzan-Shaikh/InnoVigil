// WebGL stage with ?webgl=force on SwiftShader (software GL). Runs in the `webgl`
// project (playwright.config.js): after the main project, one test at a time,
// with the full SwiftShader flag set. Static-stage checks are in stage.spec.js.
import { test, expect } from '@playwright/test';
import sharp from 'sharp';
import { HANDOVER_LIMIT_MS, STARTUP_OVERLAY, attachJson, installIntroProbe, open, readIntroProbe, trackErrors, waitForTransition } from './helpers.js';

const HERO_SLOT = 'main section[aria-labelledby="hero-title"] [data-camera-slot="home-hero"]';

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
      await expect(page.locator('canvas:not(.lens-canvas)')).toHaveCount(1); // one shared context, no second one (the partner section's 2D canvas aside)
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

/*
 * Mobile sharpness (Phase 2): the drawing buffer used to be capped at 1.15 px
 * per CSS px on phones and then lowered by the old performance monitor to 0.9.
 * On a 3× phone the buffer must now hold at least 2 px per CSS px, even on
 * SwiftShader, where every frame is slow (adaptive declines stop at the floor).
 */
test.describe('phone 390x844 at 3x (iPhone-like: 4 cores, no deviceMemory)', () => {
  test.use({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });

  test('drawing buffer keeps ≥ 2 px per CSS px and the camera is drawn', async ({ page }, testInfo) => {
    test.setTimeout(120_000);
    const errors = trackErrors(page);
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 4 });
      Object.defineProperty(navigator, 'deviceMemory', { get: () => undefined });
    });
    await open(page, '/', { intro: '0', webgl: 'force' });
    const canvas = page.locator('[data-stage="webgl"] canvas');
    await expect(canvas).toHaveCount(1, { timeout: 30_000 });
    // Long enough for several adaptive-resolution windows on a slow renderer.
    const samples = [];
    for (let i = 0; i < 8; i += 1) {
      await page.waitForTimeout(1_000);
      samples.push(await canvas.evaluate((c) => +(c.width / c.clientWidth).toFixed(3)));
    }
    const host = await page.locator('[data-stage="webgl"]').evaluate((el) => ({ ...el.dataset }));
    const antialias = await canvas.evaluate((c) => (c.getContext('webgl2') || c.getContext('webgl'))?.getContextAttributes()?.antialias ?? null);
    await attachJson(testInfo, 'buffer-density.json', { samples, host, antialias });
    testInfo.annotations.push({ type: 'density', description: `buffer px per CSS px over 8 s: ${samples.join(', ')}; ${JSON.stringify(host)}` });
    expect(Math.min(...samples), 'buffer px per CSS px never below 2').toBeGreaterThanOrEqual(2);
    expect(Number(host.dprFloor)).toBeGreaterThanOrEqual(2);
    expect(Number(host.dprTarget)).toBeLessThanOrEqual(2.5); // not blindly native 3×
    expect(antialias, 'antialiasing on').toBe(true);

    // The camera is drawn in its slot at this density.
    await page.addStyleTag({ content: 'main, header, footer { visibility: hidden !important; }' });
    await page.waitForTimeout(600);
    const png = await page.screenshot({ clip: await page.locator(HERO_SLOT).boundingBox() });
    await testInfo.attach('hero-slot-3x.png', { body: png, contentType: 'image/png' });
    const stats = await lumaStats(png);
    expect(stats.stdevLuma, 'hero slot is not a flat colour').toBeGreaterThan(8);
    expect(stats.brightFraction, 'bright pixels from the camera body').toBeGreaterThan(0.01);
    expect(errors, errors.join('\n')).toEqual([]);
  });
});

test.describe('desktop 1440x900 orb preset "off"', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test('the frame loop idles once the orbs are gone and nothing is anchored nearby, and wakes again', async ({ page }) => {
    test.setTimeout(120_000);
    await open(page, '/', { intro: '0', webgl: 'force' });
    const host = page.locator('[data-stage="webgl"]');
    await expect(host.locator('canvas')).toHaveCount(1, { timeout: 30_000 });
    await expect.poll(() => host.getAttribute('data-loop'), { timeout: 20_000 }).toBe('live');
    // Every section asks for no orbs; scroll to the last section, far from the camera slots.
    await page.evaluate(() => {
      for (const el of document.querySelectorAll('[data-orbs]')) {
        el.dataset.orbsWas = el.dataset.orbs;
        el.dataset.orbs = 'off';
      }
      const sections = document.querySelectorAll('main [data-orbs]');
      // Centred: the stage reads the preset of the section at the viewport centre, and the
      // closing section is shorter than half a screen, so 'start' would leave the footer there.
      sections[sections.length - 1].scrollIntoView({ block: 'center' });
    });
    await expect.poll(() => host.getAttribute('data-loop'), { timeout: 45_000, intervals: [500] }).toBe('idle');
    // A preset that needs orbs wakes the stage.
    await page.evaluate(() => {
      for (const el of document.querySelectorAll('[data-orbs]')) el.dataset.orbs = el.dataset.orbsWas;
    });
    await expect.poll(() => host.getAttribute('data-loop'), { timeout: 10_000 }).not.toBe('idle');
    // So does a camera anchor coming back into view.
    await page.evaluate(() => {
      for (const el of document.querySelectorAll('[data-orbs]')) el.dataset.orbs = 'off';
    });
    await expect.poll(() => host.getAttribute('data-loop'), { timeout: 45_000, intervals: [500] }).toBe('idle');
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect.poll(() => host.getAttribute('data-loop'), { timeout: 10_000 }).toBe('live');
  });
});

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

/*
 * Final refinement round: the live camera on route changes, pointer tracking and touch drag.
 * The stage reports its camera state on its host element every drawn frame:
 * data-camera ('visible' | 'hidden' | 'offscreen') and data-camera-yaw (the interaction
 * offset in milliradians: pointer tracking on desktop, the finger on touch screens).
 */

/** Per-animation-frame log of the route and the stage's camera state (page context). */
function installCameraLog() {
  const log = (window.__cameraLog = []);
  const tick = () => {
    const host = document.querySelector('[data-stage="webgl"]');
    log.push({ t: Math.round(performance.now()), path: location.pathname, camera: host?.dataset.camera ?? '' });
    if (log.length < 30000) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

const cameraState = (page) => page.locator('[data-stage="webgl"]').getAttribute('data-camera');
const cameraYaw = async (page) => Number(await page.locator('[data-stage="webgl"]').getAttribute('data-camera-yaw')) / 1000;

async function openWithLiveCamera(page) {
  await open(page, '/', { intro: '0', webgl: 'force' });
  await expect.poll(() => cameraState(page), { timeout: 45_000, message: 'live camera drawn on Home' }).toBe('visible');
  // The still has faded and input is accepted (the slot is marked once the live model is drawn).
  await expect(page.locator(HERO_SLOT)).toHaveAttribute('data-interactive', 'drag', { timeout: 30_000 });
}

function framesOffHome(log) {
  return log.filter((e) => e.path !== '/' && e.camera === 'visible');
}

test.describe('final round: camera route visibility, desktop 1440x900', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test('the camera is never drawn on another route (header links, Back) and returns on Home', async ({ page }) => {
    test.setTimeout(150_000);
    const errors = trackErrors(page);
    await openWithLiveCamera(page);
    await page.evaluate(installCameraLog);
    const nav = page.locator('header nav[aria-label="Primary"]');
    for (const to of ['/about', '/industries']) {
      await nav.locator(`a[href="${to}"]`).click();
      await waitForTransition(page, to);
      await page.waitForTimeout(800);
      await page.goBack();
      await expect(page).toHaveURL(/localhost:\d+\/(\?.*)?$/);
      await expect.poll(() => cameraState(page), { timeout: 45_000, message: `camera back on Home after ${to}` }).toBe('visible');
    }
    const log = await page.evaluate(() => window.__cameraLog);
    expect(log.some((e) => e.path === '/about') && log.some((e) => e.path === '/industries'), 'both routes were logged').toBe(true);
    const off = framesOffHome(log);
    expect(off, `frames with the camera drawn on another route: ${JSON.stringify(off.slice(0, 5))}`).toEqual([]);
    expect(errors, errors.join('\n')).toEqual([]);
  });

  test('the camera turns toward the mouse (left and right of the page give different angles)', async ({ page }) => {
    test.setTimeout(120_000);
    await openWithLiveCamera(page);
    // The entrance turn ends before tracking matters; keep the pointer moving (tracking eases off after 3.5 s idle).
    const settleAt = async (x, y) => {
      let yaw = 0;
      for (let i = 0; i < 24; i += 1) {
        await page.mouse.move(x + (i % 2 ? 6 : -6), y);
        await page.waitForTimeout(250);
        yaw = await cameraYaw(page);
      }
      return yaw;
    };
    const left = await settleAt(90, 450);
    const right = await settleAt(1350, 450);
    expect(Math.abs(right - left), `yaw left ${left} rad, right ${right} rad`).toBeGreaterThan(0.08);
  });
});

test.describe('final round: phone 390x844, touch', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  test('opening a page from the mobile menu never shows the camera over it', async ({ page }) => {
    test.setTimeout(150_000);
    await openWithLiveCamera(page);
    await page.evaluate(installCameraLog);
    await page.locator('button[aria-controls="mobile-menu"]').click();
    await expect(page.locator('#mobile-menu')).toBeVisible();
    await page.locator('#mobile-menu a[href="/solutions"]').click();
    await waitForTransition(page, '/solutions');
    await page.waitForTimeout(800);
    const log = await page.evaluate(() => window.__cameraLog);
    expect(log.some((e) => e.path === '/solutions')).toBe(true);
    const off = framesOffHome(log);
    expect(off, `frames with the camera drawn on another route: ${JSON.stringify(off.slice(0, 5))}`).toEqual([]);
  });

  test('a vertical swipe on the camera scrolls the page without turning it; a horizontal drag turns it', async ({ page, context }) => {
    test.setTimeout(150_000);
    await openWithLiveCamera(page);
    await page.waitForTimeout(2600); // entrance turn
    const cdp = await context.newCDPSession(page);
    const touch = (type, x, y) =>
      cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, radiusX: 8, radiusY: 8, force: 1, id: 1 }] });
    const box = await page.locator(HERO_SLOT).boundingBox();
    const cx = box.x + box.width * 0.5;
    const cy = box.y + box.height * 0.5;
    const gesture = async (dx, dy, steps = 16) => {
      await touch('touchStart', cx, cy);
      for (let i = 1; i <= steps; i += 1) {
        await touch('touchMove', cx + (dx * i) / steps, cy + (dy * i) / steps);
        await page.waitForTimeout(16);
      }
    };

    // 1. Vertical swipe: the browser scrolls; the interaction offset stays at rest.
    const y0 = await page.evaluate(() => window.scrollY);
    await gesture(4, -260);
    await touch('touchEnd');
    await page.waitForTimeout(1200);
    const y1 = await page.evaluate(() => window.scrollY);
    expect(y1 - y0, 'page scrolled by the vertical swipe').toBeGreaterThan(100);
    expect(Math.abs(await cameraYaw(page)), 'camera not turned by the vertical swipe').toBeLessThan(0.03);

    // 2. Back to the top, then a horizontal drag turns the camera while the finger is down.
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(1500);
    const y2 = await page.evaluate(() => window.scrollY);
    await gesture(box.width * 0.42, 6);
    await expect.poll(() => cameraYaw(page), { timeout: 15_000, message: 'camera turned by the drag' }).toBeGreaterThan(0.15);
    await touch('touchEnd');
    expect(Math.abs((await page.evaluate(() => window.scrollY)) - y2), 'a horizontal drag does not scroll').toBeLessThan(20);
  });
});
