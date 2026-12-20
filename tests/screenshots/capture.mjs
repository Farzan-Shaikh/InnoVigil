// Captures the screenshot set from the preview build.
// Prerequisite: `npm run build` and `npx vite preview --port 4173 --strictPort` running.
// Usage: node tests/screenshots/capture.mjs [--only=static|webgl|startup|defects] [--out=dir]
// Output defaults to docs/screenshots/final-review/capture/ so earlier evidence
// (the Phase 1 set in docs/screenshots/ and docs/screenshots/phase-2/) is never overwritten.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from '@playwright/test';

const BASE = process.env.QA_BASE_URL || 'http://localhost:4173';
const OUT = process.argv.find((a) => a.startsWith('--out='))?.slice(6) || process.env.SCREENSHOT_OUT || 'docs/screenshots/final-review/capture';
const only = process.argv.find((a) => a.startsWith('--only='))?.slice(7);
const DEFAULT_ARGS = ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
const SWIFTSHADER_ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];

const ROUTES = [
  ['/', 'home'],
  ['/about', 'about'],
  ['/solutions', 'solutions'],
  ['/industries', 'industries'],
  ['/leadership', 'leadership'],
  ['/contact', 'contact'],
  ['/this-page-does-not-exist', '404'],
];
const DESKTOP = { viewport: { width: 1440, height: 900 } };
const MOBILE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 };

mkdirSync(join(OUT, 'retest'), { recursive: true });
const index = [];
const url = (path, query) => `${BASE}${path}${path.includes('?') ? '&' : '?'}${query}`;

async function settle(page) {
  await page.waitForSelector('main h1', { timeout: 30_000 });
  // The site faces (src/styles/index.css): Manrope for headings, Inter for text.
  await page.evaluate(async () => {
    await Promise.all([document.fonts.load('680 16px "Manrope Variable"'), document.fonts.load('400 16px "Inter Variable"')]);
    await document.fonts.ready;
  });
}

async function shot(page, file, note) {
  const path = join(OUT, file);
  await page.screenshot({ path });
  index.push({ file: path.replace(/\\/g, '/'), note });
  console.log(`saved ${path}`);
}

async function staticSet() {
  const browser = await chromium.launch({ args: DEFAULT_ARGS });
  for (const [label, opts] of [
    ['desktop', DESKTOP],
    ['mobile', MOBILE],
  ]) {
    for (const [path, slug] of ROUTES) {
      const context = await browser.newContext(opts);
      const page = await context.newPage();
      await page.goto(url(path, 'intro=0'), { waitUntil: 'load' });
      await settle(page);
      await page.waitForTimeout(2600); // headline decode + intro reveals
      await shot(page, `${label}-${slug}.png`, `${label} ${opts.viewport.width}x${opts.viewport.height}, ${path}?intro=0, static stage`);
      await context.close();
    }
  }
  await browser.close();
}

async function webglSet() {
  const browser = await chromium.launch({ args: SWIFTSHADER_ARGS });
  for (const [file, path, opts] of [
    ['desktop-home-webgl.png', '/', DESKTOP],
    ['mobile-home-webgl.png', '/', MOBILE],
    ['desktop-about-webgl.png', '/about', DESKTOP],
  ]) {
    const context = await browser.newContext(opts);
    const page = await context.newPage();
    await page.goto(url(path, 'intro=0&webgl=force'), { waitUntil: 'load' });
    await settle(page);
    await page.waitForSelector('[data-stage="webgl"] canvas', { timeout: 30_000 });
    await page.waitForTimeout(7500);
    await shot(page, file, `${opts.viewport.width}x${opts.viewport.height}, ${path}?intro=0&webgl=force (SwiftShader), after 7.5 s`);
    await context.close();
  }
  await browser.close();
}

async function startupSet() {
  const browser = await chromium.launch({ args: SWIFTSHADER_ARGS });
  const plan = [
    ['desktop', DESKTOP, 300],
    ['desktop', DESKTOP, 900],
    ['desktop', DESKTOP, 1600],
    ['mobile', MOBILE, 900],
    // Reference: static stage (SwiftShader stalls the WebGL run around 1–3.7 s, so 1600 ms is rarely hit there).
    ['desktop', DESKTOP, 1600, 'intro=1', 'static'],
  ];
  for (const [label, opts, at, query = 'intro=1&webgl=force', suffix = ''] of plan) {
    // One navigation per frame so each capture is timed from its own navigation start.
    // SwiftShader can stall the renderer; retry until the capture starts within 250 ms of the target.
    let best = null;
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const context = await browser.newContext(opts);
      const page = await context.newPage();
      await page.goto(url('/', query), { waitUntil: 'commit' });
      await page.waitForFunction((t) => performance.now() >= t, at, { polling: 16, timeout: 30_000 });
      const actual = await page.evaluate(() => Math.round(performance.now()));
      const buffer = await page.screenshot();
      await context.close();
      if (!best || Math.abs(actual - at) < Math.abs(best.actual - at)) best = { actual, buffer, attempt };
      if (Math.abs(actual - at) <= 250) break;
    }
    const file = `startup-${label}-${at}${suffix ? `-${suffix}` : ''}.png`;
    writeFileSync(join(OUT, file), best.buffer);
    index.push({ file: `${OUT}/${file}`, note: `${label}, /?${query}, requested ${at} ms, captured at ${best.actual} ms after navigation start (attempt ${best.attempt + 1})` });
    console.log(`saved ${file} at ${best.actual} ms`);
  }
  await browser.close();
}

// Re-test evidence for the defects fixed after the first QA pass (element outlined in cyan).
async function defectSet() {
  const browser = await chromium.launch({ args: DEFAULT_ARGS });
  const cases = [
    ['retest/def-02-solutions-320-overflow.png', '/solutions', { viewport: { width: 320, height: 800 }, isMobile: true, hasTouch: true }, '#solution-button-cctv', 'DEF-02'],
    // Final round: sector names are h4 cards inside three groups.
    ['retest/def-03-industries-h2-1024.png', '/industries', { viewport: { width: 1024, height: 768 } }, '#infrastructure-title', 'DEF-03'],
    ['retest/def-05-about-h1-1920.png', '/about', { viewport: { width: 1920, height: 1080 } }, '#page-title', 'DEF-05'],
    ['retest/def-05-about-company-h2-1024.png', '/about', { viewport: { width: 1024, height: 768 } }, '#about-company', 'DEF-05'],
    ['retest/def-06-home-landscape-667x375.png', '/', { viewport: { width: 667, height: 375 }, isMobile: true, hasTouch: true }, null, 'DEF-06'],
    ['retest/def-07-deeplink-solutions-iot.png', '/solutions#iot', DESKTOP, null, 'DEF-07'],
  ];
  for (const [file, path, opts, sel, id] of cases) {
    const context = await browser.newContext(opts);
    const page = await context.newPage();
    const [p, hash] = path.split('#');
    await page.goto(`${url(p, 'intro=0')}${hash ? `#${hash}` : ''}`, { waitUntil: 'load' });
    await settle(page);
    await page.waitForTimeout(1500);
    if (sel) {
      await page.evaluate((s) => {
        const el = document.querySelector(s);
        el.scrollIntoView({ block: 'center' });
        el.style.outline = '2px dashed #00e5ff';
      }, sel);
      await page.waitForTimeout(1600);
    }
    await shot(page, file, `${id}: ${opts.viewport.width}x${opts.viewport.height} ${path}${sel ? ` (outlined: ${sel})` : ''}`);
    await context.close();
  }
  await browser.close();
}

if (!only || only === 'static') await staticSet();
if (!only || only === 'webgl') await webglSet();
if (!only || only === 'startup') await startupSet();
if (!only || only === 'defects') await defectSet();
writeFileSync(join(OUT, only ? `index-${only}.json` : 'index.json'), JSON.stringify(index, null, 2));
