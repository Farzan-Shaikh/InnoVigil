// Exploratory probe: h1 scrollWidth vs clientWidth over time (does overflow depend on the decode animation?).
// Usage: node tests/tools/h1-over-time.mjs /about 1920 1080 [selector]
import { chromium } from '@playwright/test';

const [path = '/about', w = '1920', h = '1080', sel = 'main h1'] = process.argv.slice(2);
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: Number(w), height: Number(h) } });
await page.goto(`http://localhost:4173${path}?intro=0`, { waitUntil: 'load' });
await page.waitForSelector(sel);
const samples = [];
for (let i = 0; i < 12; i += 1) {
  samples.push(
    await page.evaluate((s) => {
      const el = document.querySelector(s);
      const words = [...el.querySelectorAll('[data-w]')];
      const r = el.getBoundingClientRect();
      const wordsRight = Math.max(r.right, ...words.map((x) => x.getBoundingClientRect().right));
      const digitsRight = Math.max(r.right, ...[...el.querySelectorAll('[data-w] > span:last-child > span')].map((x) => x.getBoundingClientRect().right));
      return {
        t: Math.round(performance.now()),
        fonts: document.fonts.status,
        state: el.querySelector('[data-binary-reveal]')?.dataset.binaryState,
        scrollW: el.scrollWidth,
        clientW: el.clientWidth,
        wordsOver: Math.round(wordsRight - r.right),
        digitsOver: Math.round(digitsRight - r.right),
        fontFamily: getComputedStyle(el.querySelector('[data-w]') || el).fontFamily.slice(0, 20),
      };
    }, sel),
  );
  await page.waitForTimeout(300);
}
console.table(samples);
await browser.close();
