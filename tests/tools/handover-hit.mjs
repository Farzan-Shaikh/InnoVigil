// Exploratory probe: after the startup hand-over, when does a header link actually receive pointer hits?
import { chromium } from '@playwright/test';

const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
for (const reduced of [false, true]) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: reduced ? 'reduce' : 'no-preference' });
  await page.addInitScript(() => {
    window.__hit = { handover: null, firstHit: null, samples: [] };
    const loop = () => {
      const now = performance.now();
      const intro = document.documentElement.dataset.intro;
      const link = document.querySelector('header nav a[href="/about"]');
      if (window.__seen && !intro && window.__hit.handover === null) window.__hit.handover = now;
      if (intro === 'playing') window.__seen = true;
      if (link && window.__hit.handover !== null) {
        const r = link.getBoundingClientRect();
        const el = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        const ok = Boolean(el && link.contains(el));
        if (window.__hit.samples.length < 400) window.__hit.samples.push([Math.round(now), ok, el?.closest('[role="status"]') ? 'overlay' : el?.tagName]);
        if (ok && window.__hit.firstHit === null) window.__hit.firstHit = now;
      }
      if (window.__hit.firstHit === null) requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  });
  await page.goto('http://localhost:4173/?intro=1');
  await page.waitForFunction(() => window.__hit.firstHit !== null, null, { timeout: 20000 });
  const r = await page.evaluate(() => ({ handover: Math.round(window.__hit.handover), firstHit: Math.round(window.__hit.firstHit), first: window.__hit.samples.slice(0, 3) }));
  console.log(JSON.stringify({ reduced, ...r, blockedMs: r.firstHit - r.handover }));
  await page.close();
}
await browser.close();
