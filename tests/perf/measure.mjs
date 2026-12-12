// Performance measurements against the production preview build (plain Node, no test runner).
// Prerequisite: `npm run build` and `npx vite preview --port 4173 --strictPort` running.
// Usage: node tests/perf/measure.mjs [--runs=3]
//
// Profiles
//   desktop  1440x900, no throttling
//   mobile   390x844 @2x, touch, CDP CPU throttling x4, network 150 ms RTT / 1.6 Mbps down / 750 Kbps up
// Every run uses a fresh browser context (cold cache). Medians of N runs are reported.
// Headless Chromium only has SwiftShader, so these runs use the static stage (no WebGL chunk)
// except the dedicated ?intro=1&webgl=force run, which records the startup hand-over and the chunk size.
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync, brotliCompressSync } from 'node:zlib';
import { chromium } from '@playwright/test';
import { installIntroProbe } from '../e2e/helpers.js';

const BASE = process.env.QA_BASE_URL || 'http://localhost:4173';
const RUNS = Number(process.argv.find((a) => a.startsWith('--runs='))?.slice(7) || 3);
const DEFAULT_ARGS = ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
const SWIFTSHADER_ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];

const PROFILES = {
  desktop: { context: { viewport: { width: 1440, height: 900 } }, settleMs: 3000 },
  mobile: {
    context: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
    cpu: 4,
    network: { offline: false, latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 },
    settleMs: 6000,
  },
};

/** Init script: observers registered before any app code so nothing is missed. */
function installObservers() {
  window.__perf = { lcp: [], shifts: [], longTasks: [] };
  const describe = (el) => {
    if (!el) return null;
    const cls = typeof el.className === 'string' ? el.className.trim().split(/\s+/).slice(0, 2).join('.') : '';
    return `${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ''}${cls ? `.${cls}` : ''}`;
  };
  try {
    new PerformanceObserver((list) => {
      for (const e of list.getEntries()) {
        window.__perf.lcp.push({ t: e.startTime, size: e.size, el: describe(e.element), url: e.url || '', text: (e.element?.textContent || '').trim().slice(0, 40) });
      }
    }).observe({ type: 'largest-contentful-paint', buffered: true });
    new PerformanceObserver((list) => {
      for (const e of list.getEntries()) window.__perf.shifts.push({ t: e.startTime, value: e.value, input: e.hadRecentInput });
    }).observe({ type: 'layout-shift', buffered: true });
    new PerformanceObserver((list) => {
      for (const e of list.getEntries()) window.__perf.longTasks.push({ t: e.startTime, d: e.duration });
    }).observe({ type: 'longtask', buffered: true });
  } catch {
    /* unsupported entry type */
  }
}

function collect() {
  const nav = performance.getEntriesByType('navigation')[0];
  const resources = performance.getEntriesByType('resource');
  const fcp = performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? null;
  const lcpEntry = window.__perf.lcp[window.__perf.lcp.length - 1] || null;
  // CLS: largest session window (gap < 1 s, window < 5 s), excluding shifts after input.
  let cls = 0;
  let windowValue = 0;
  let windowStart = -Infinity;
  let last = -Infinity;
  let clsSum = 0;
  for (const s of window.__perf.shifts) {
    if (s.input) continue;
    clsSum += s.value;
    if (s.t - last > 1000 || s.t - windowStart > 5000) {
      windowValue = 0;
      windowStart = s.t;
    }
    windowValue += s.value;
    last = s.t;
    cls = Math.max(cls, windowValue);
  }
  const isJs = (r) => r.initiatorType === 'script' || /\.m?js(\?|$)/.test(r.name);
  const sum = (list, key) => list.reduce((a, r) => a + (r[key] || 0), 0);
  const js = resources.filter(isJs);
  const tbt = window.__perf.longTasks.filter((t) => fcp === null || t.t >= fcp).reduce((a, t) => a + Math.max(0, t.d - 50), 0);
  return {
    fcp,
    lcp: lcpEntry?.t ?? null,
    lcpElement: lcpEntry ? lcpEntry.url || `${lcpEntry.el} "${lcpEntry.text}"` : null,
    cls,
    clsSum,
    transferBytes: (nav?.transferSize || 0) + sum(resources, 'transferSize'),
    encodedBytes: (nav?.encodedBodySize || 0) + sum(resources, 'encodedBodySize'),
    decodedBytes: (nav?.decodedBodySize || 0) + sum(resources, 'decodedBodySize'),
    requests: resources.length + 1,
    jsTransferBytes: sum(js, 'transferSize'),
    jsDecodedBytes: sum(js, 'decodedBodySize'),
    jsFiles: js.length,
    domContentLoaded: nav?.domContentLoadedEventEnd ?? null,
    load: nav?.loadEventEnd ?? null,
    longTasks: window.__perf.longTasks.length,
    tbt,
    stageChunk: resources.filter((r) => /\/assets\/Stage-[^/]+\.js$/.test(r.name)).map((r) => ({ transfer: r.transferSize, encoded: r.encodedBodySize, decoded: r.decodedBodySize }))[0] || null,
    compressed: resources.some((r) => r.encodedBodySize > 0 && r.encodedBodySize < r.decodedBodySize),
  };
}

async function measure(browser, profileName, path, query = 'intro=0', { intro = false } = {}) {
  const profile = PROFILES[profileName];
  const context = await browser.newContext(profile.context);
  const page = await context.newPage();
  await page.addInitScript(installObservers);
  if (intro) await page.addInitScript(installIntroProbe);
  const cdp = await context.newCDPSession(page);
  if (profile.cpu) await cdp.send('Emulation.setCPUThrottlingRate', { rate: profile.cpu });
  if (profile.network) {
    await cdp.send('Network.enable');
    await cdp.send('Network.emulateNetworkConditions', profile.network);
  }
  await page.goto(`${BASE}${path}${path.includes('?') ? '&' : '?'}${query}`, { waitUntil: 'load', timeout: 120_000 });
  await page.waitForLoadState('networkidle', { timeout: 60_000 }).catch(() => {});
  if (intro) await page.waitForFunction(() => window.__intro?.handoverAt !== null, null, { timeout: 30_000 }).catch(() => {});
  await page.waitForTimeout(profile.settleMs);
  const result = await page.evaluate(collect);
  if (intro) result.intro = await page.evaluate(() => window.__intro);
  await context.close();
  return result;
}

const median = (xs) => {
  const v = xs.filter((x) => typeof x === 'number' && Number.isFinite(x)).sort((a, b) => a - b);
  if (!v.length) return null;
  const m = Math.floor(v.length / 2);
  return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2;
};
const kb = (b) => (b === null ? '–' : `${(b / 1024).toFixed(1)} KB`);
const ms = (t) => (t === null ? '–' : `${Math.round(t)} ms`);

function summarise(label, runs) {
  const keys = ['fcp', 'lcp', 'cls', 'clsSum', 'transferBytes', 'encodedBytes', 'decodedBytes', 'requests', 'jsTransferBytes', 'jsDecodedBytes', 'domContentLoaded', 'load', 'tbt', 'longTasks'];
  const med = Object.fromEntries(keys.map((k) => [k, median(runs.map((r) => r[k]))]));
  return { label, runs: runs.length, median: med, lcpElements: [...new Set(runs.map((r) => r.lcpElement))], compressed: runs.some((r) => r.compressed), raw: runs };
}

function distChunkSizes() {
  const dir = 'dist/assets';
  const files = readdirSync(dir).filter((f) => /^Stage-.*\.js$/.test(f));
  return files.map((f) => {
    const buf = readFileSync(join(dir, f));
    return { file: f, raw: statSync(join(dir, f)).size, gzip: gzipSync(buf, { level: 9 }).length, brotli: brotliCompressSync(buf).length };
  });
}

const results = { date: new Date().toISOString(), base: BASE, runsPerCase: RUNS, cases: [] };
const staticBrowser = await chromium.launch({ args: DEFAULT_ARGS });
for (const profile of ['desktop', 'mobile']) {
  for (const path of ['/', '/leadership']) {
    const runs = [];
    for (let i = 0; i < RUNS; i += 1) runs.push(await measure(staticBrowser, profile, path));
    const s = summarise(`${profile} ${path}`, runs);
    results.cases.push(s);
    console.log(`done ${s.label}`);
  }
}
await staticBrowser.close();

const glBrowser = await chromium.launch({ args: SWIFTSHADER_ARGS });
const introRuns = [];
for (let i = 0; i < RUNS; i += 1) introRuns.push(await measure(glBrowser, 'desktop', '/', 'intro=1&webgl=force', { intro: true }));
await glBrowser.close();
const introSummary = summarise('desktop / ?intro=1&webgl=force', introRuns);
introSummary.handover = {
  overlayAt: median(introRuns.map((r) => r.intro?.overlayAt)),
  digitsAt: median(introRuns.map((r) => r.intro?.digitsAt)),
  handoverAt: median(introRuns.map((r) => r.intro?.handoverAt)),
  unmountAt: median(introRuns.map((r) => r.intro?.unmountAt)),
  all: introRuns.map((r) => Math.round(r.intro?.handoverAt ?? -1)),
};
introSummary.stageChunk = introRuns.map((r) => r.stageChunk).find(Boolean) || null;
results.cases.push(introSummary);
results.stageChunkDist = distChunkSizes();

// Table
const rows = results.cases.map((c) => [
  c.label,
  ms(c.median.fcp),
  ms(c.median.lcp),
  c.median.cls === null ? '–' : c.median.cls.toFixed(3),
  kb(c.median.transferBytes),
  String(c.median.requests),
  kb(c.median.jsTransferBytes),
  ms(c.median.load),
  ms(c.median.tbt),
]);
const head = ['case', 'FCP', 'LCP', 'CLS', 'transferred', 'requests', 'JS transferred', 'load', 'TBT*'];
const widths = head.map((h, i) => Math.max(h.length, ...rows.map((r) => r[i].length)));
const line = (cells) => `| ${cells.map((c, i) => c.padEnd(widths[i])).join(' | ')} |`;
console.log(`\nMedians of ${RUNS} runs (cold cache)`);
console.log(line(head));
console.log(`|${widths.map((w) => '-'.repeat(w + 2)).join('|')}|`);
for (const r of rows) console.log(line(r));
console.log(`\nStartup (desktop, ?intro=1&webgl=force, SwiftShader): overlay ${ms(introSummary.handover.overlayAt)}, digits ${ms(introSummary.handover.digitsAt)}, hand-over ${ms(introSummary.handover.handoverAt)} (runs: ${introSummary.handover.all.join(', ')} ms), overlay removed ${ms(introSummary.handover.unmountAt)}`);
console.log(`Stage chunk over the wire: ${JSON.stringify(introSummary.stageChunk)}; dist: ${JSON.stringify(results.stageChunkDist)}`);
console.log(`Responses compressed by the preview server: ${results.cases.some((c) => c.compressed)}`);
console.log('LCP elements:', results.cases.map((c) => `${c.label}: ${c.lcpElements.join(' / ')}`).join('\n  '));
console.log('* TBT approximated from long tasks after FCP (headless, software GL).');
writeFileSync('tests/perf/results.json', JSON.stringify(results, null, 2));
console.log('\nwrote tests/perf/results.json');
