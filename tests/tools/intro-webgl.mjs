// Exploratory probe: startup timeline for /?intro=1&webgl=force (or a given URL) with chosen flags.
// Usage: node tests/tools/intro-webgl.mjs "/?intro=1&webgl=force" [full|default] [runs]
import { chromium } from '@playwright/test';
import { installIntroProbe } from '../e2e/helpers.js';

const url = process.argv[2] || '/?intro=1&webgl=force';
const flags = process.argv[3] || 'full';
const runs = Number(process.argv[4] || 2);
const ARGS = {
  full: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  default: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
}[flags];
const browser = await chromium.launch({ args: ARGS });
for (let i = 0; i < runs; i += 1) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  page.on('console', (m) => m.type() !== 'debug' && console.log(`   [${m.type()}] ${m.text().slice(0, 140)}`));
  await page.addInitScript(installIntroProbe);
  const t0 = Date.now();
  await page.goto(`http://localhost:4173${url}`, { waitUntil: 'commit' });
  try {
    await page.waitForFunction(() => window.__intro && window.__intro.unmountAt !== null, null, { timeout: 30000, polling: 200 });
  } catch {
    console.log('   timed out waiting for unmount');
  }
  const r = await page.evaluate(() => ({
    ...window.__intro,
    fcp: performance.getEntriesByName('first-contentful-paint')[0]?.startTime,
    dcl: performance.getEntriesByType('navigation')[0]?.domContentLoadedEventEnd,
    stage: document.querySelector('[data-stage]')?.dataset.stage,
  }));
  console.log(JSON.stringify({ run: i, wall: Date.now() - t0, ...Object.fromEntries(Object.entries(r).map(([k, v]) => [k, typeof v === 'number' ? Math.round(v) : v])) }));
  await context.close();
}
await browser.close();
