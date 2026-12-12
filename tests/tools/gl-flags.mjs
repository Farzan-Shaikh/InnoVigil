// Exploratory probe: which launch flags give a WebGL context, and how fast lazy routes render with them.
// Usage: node tests/tools/gl-flags.mjs [--nofx]   (--nofx disables backdrop-filter and orb animation/blur)
import { chromium } from '@playwright/test';

const nofx = process.argv.includes('--nofx');
const only = process.argv.find((a) => a.startsWith('--set='))?.slice(6);
const sets = {
  plain: [],
  unsafe: ['--enable-unsafe-swiftshader'],
  full: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  angle: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  blocklist: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
};
const NOFX = `.surface-light{-webkit-backdrop-filter:none!important;backdrop-filter:none!important}
.iv-static-orb{animation:none!important;filter:none!important}
[class*="backdrop-blur"]{-webkit-backdrop-filter:none!important;backdrop-filter:none!important}`;

for (const [name, args] of Object.entries(sets)) {
  if (only && name !== only) continue;
  const browser = await chromium.launch({ args });
  const times = [];
  let renderer = '';
  for (const path of ['/', '/about', '/leadership', '/contact', '/about', '/leadership', '/about']) {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    if (nofx) {
      await context.addInitScript((css) => {
        document.addEventListener('DOMContentLoaded', () => {
          const s = document.createElement('style');
          s.textContent = css;
          document.head.appendChild(s);
        });
      }, NOFX);
    }
    const page = await context.newPage();
    const t0 = Date.now();
    await page.goto(`http://localhost:4173${path}?intro=0`, { waitUntil: 'load' });
    await page.waitForSelector('main h1', { timeout: 90000 });
    times.push(Date.now() - t0);
    if (!renderer) {
      renderer = await page.evaluate(() => {
        const c = document.createElement('canvas');
        const gl = c.getContext('webgl2') || c.getContext('webgl');
        if (!gl) return 'NO WEBGL';
        const info = gl.getExtension('WEBGL_debug_renderer_info');
        return String(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)).slice(0, 40);
      });
    }
    await context.close();
  }
  console.log(JSON.stringify({ name, nofx, renderer, times }));
  await browser.close();
}
