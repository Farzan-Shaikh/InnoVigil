// Exploratory probe: finds elements wider than the viewport and headings whose words overflow their box.
// Usage: node tests/tools/geometry.mjs /path width height [shot.png] [selectorToShoot]
import { chromium } from '@playwright/test';

const [path = '/', w = '1440', h = '900', shot, shootSel] = process.argv.slice(2);
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const width = Number(w);
const page = await browser.newPage({ viewport: { width, height: Number(h) }, isMobile: width < 700, hasTouch: width < 700 });
await page.goto(`http://localhost:4173${path}${path.includes('?') ? '&' : '?'}intro=0`, { waitUntil: 'load' });
await page.waitForSelector('main h1');
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(1200);
const out = await page.evaluate(() => {
  const vw = document.documentElement.clientWidth;
  const d = (el) => `${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''}${typeof el.className === 'string' && el.className ? '.' + el.className.trim().split(/\s+/).slice(0, 4).join('.') : ''}`;
  const wide = [];
  for (const el of document.querySelectorAll('body *')) {
    const r = el.getBoundingClientRect();
    if (r.width && r.right > vw + 1 && !el.closest('.sr-only')) wide.push({ el: d(el), right: Math.round(r.right), width: Math.round(r.width), parent: d(el.parentElement) });
  }
  const headings = [];
  for (const hd of document.querySelectorAll('main h1, main h2')) {
    if (hd.scrollWidth <= hd.clientWidth + 2) continue;
    const hr = hd.getBoundingClientRect();
    const words = [...hd.querySelectorAll('[data-w], [data-mask-line]')].map((x) => x.getBoundingClientRect());
    const maxRight = Math.max(...words.map((r) => r.right), hr.right);
    headings.push({ el: d(hd), text: (hd.querySelector('.sr-only')?.textContent || hd.textContent).trim().slice(0, 50), boxLeft: Math.round(hr.left), boxRight: Math.round(hr.right), wordsRight: Math.round(maxRight), overflowPx: Math.round(maxRight - hr.right) });
  }
  return { vw, scrollWidth: document.documentElement.scrollWidth, wide: wide.slice(0, 25), headings };
});
console.log(JSON.stringify(out, null, 2));
if (shot) {
  if (shootSel) {
    await page.evaluate((sel) => {
      const el = document.querySelector(sel);
      el.scrollIntoView({ block: 'center' });
      el.style.outline = '2px dashed #00e5ff';
    }, shootSel);
    await page.waitForTimeout(1600);
  }
  await page.screenshot({ path: shot });
}
await browser.close();
