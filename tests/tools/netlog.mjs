// Exploratory probe: request timeline for routes until the h1 renders (new context per route).
// Usage: node tests/tools/netlog.mjs /about /leadership ...   (--plain: no SwiftShader flags)
import { chromium } from '@playwright/test';

const ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
const paths = process.argv.slice(2).filter((a) => a.startsWith('/'));
const browser = await chromium.launch({ args: process.argv.includes('--plain') ? [] : ARGS });
for (const path of paths.length ? paths : ['/about']) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  const t0 = Date.now();
  const lines = [];
  const log = (s) => lines.push(`${String(Date.now() - t0).padStart(6)} ms  ${s}`);
  page.on('request', (r) => log(`-> ${r.url().replace('http://localhost:4173', '')}`));
  page.on('requestfinished', (r) => log(`<- ${r.url().replace('http://localhost:4173', '')}`));
  page.on('requestfailed', (r) => log(`xx ${r.url()} ${r.failure()?.errorText}`));
  page.on('console', (m) => log(`[${m.type()}] ${m.text().slice(0, 200)}`));
  page.on('pageerror', (e) => log(`[pageerror] ${e.message}`));
  await page.goto(`http://localhost:4173${path}${path.includes('?') ? '&' : '?'}intro=0`, { waitUntil: 'load' });
  log('load');
  await page.waitForSelector('main h1', { timeout: 90000 });
  log('h1');
  const total = Date.now() - t0;
  console.log(`== ${path}: h1 after ${total} ms`);
  if (total > 3000) console.log(lines.join('\n'));
  await context.close();
}
await browser.close();
