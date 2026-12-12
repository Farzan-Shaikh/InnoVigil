// Exploratory probe: does a direct load of /solutions#iot scroll to the item? Samples scrollY over time.
// Usage: node tests/tools/deeplink.mjs "/solutions?intro=0#iot" [--reduce]
import { chromium } from '@playwright/test';

const url = process.argv[2] || '/solutions?intro=0#iot';
const reduce = process.argv.includes('--reduce');
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: reduce ? 'reduce' : 'no-preference' });
page.on('console', (m) => console.log(`[${m.type()}] ${m.text().slice(0, 160)}`));
await page.goto(`http://localhost:4173${url}`, { waitUntil: 'load' });
const id = url.split('#')[1];
for (let i = 0; i < 14; i += 1) {
  const s = await page.evaluate((x) => {
    const el = document.getElementById(x);
    return {
      t: Math.round(performance.now()),
      scrollY: Math.round(window.scrollY),
      top: el ? Math.round(el.getBoundingClientRect().top) : null,
      docH: document.documentElement.scrollHeight,
      lenis: document.documentElement.className,
      intro: document.documentElement.dataset.intro || '',
    };
  }, id);
  console.log(JSON.stringify(s));
  await page.waitForTimeout(350);
}
await browser.close();
