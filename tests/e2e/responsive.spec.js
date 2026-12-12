// Layout integrity across phone, tablet and desktop widths on every route.
import { test, expect } from '@playwright/test';
import { ROUTES, open, attachJson } from './helpers.js';

const VIEWPORTS = [
  { width: 320, height: 800, phone: true },
  { width: 360, height: 800, phone: true },
  { width: 375, height: 812, phone: true },
  { width: 390, height: 844, phone: true },
  { width: 430, height: 932, phone: true },
  { width: 768, height: 1024 },
  { width: 1024, height: 768 },
  { width: 1280, height: 900 },
  { width: 1440, height: 900 },
  { width: 1920, height: 1080 },
];

/** Measures everything the layout assertions need, in one pass inside the page. */
function measureLayout() {
  const vw = document.documentElement.clientWidth;
  const doc = { scrollWidth: document.documentElement.scrollWidth, clientWidth: vw, innerWidth: window.innerWidth };

  const describe = (el) => {
    const id = el.id ? `#${el.id}` : '';
    const cls = typeof el.className === 'string' && el.className ? `.${el.className.trim().split(/\s+/).slice(0, 3).join('.')}` : '';
    return `${el.tagName.toLowerCase()}${id}${cls}`;
  };
  const textOf = (el) => (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 60);

  // Intentionally hidden or off-screen content is not judged.
  const skipped = (el) => {
    if (el.closest('.sr-only, [hidden], #mobile-menu, .skip-link')) return true;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') return true;
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) return true;
    if (r.right <= 0) return true; // honeypot at left -9999px and similar
    return false;
  };

  const overflowingText = [];
  for (const el of document.querySelectorAll('main h1, main h2, main h3, main p, main a, main li, footer p, footer a, footer li')) {
    if (skipped(el)) continue;
    const r = el.getBoundingClientRect();
    if (r.right > vw + 1 || r.left < -1) {
      overflowingText.push({ el: describe(el), text: textOf(el), left: Math.round(r.left), right: Math.round(r.right), vw });
    }
  }

  const headingOverflow = [];
  for (const el of document.querySelectorAll('main h1, main h2')) {
    if (skipped(el)) continue;
    // Words are nowrap inline-blocks, so a word wider than the column shows up here.
    if (el.scrollWidth > el.clientWidth + 2) {
      const sr = el.querySelector('.sr-only');
      headingOverflow.push({
        el: describe(el),
        text: (sr ? sr.textContent : textOf(el)).trim().slice(0, 60),
        scrollWidth: el.scrollWidth,
        clientWidth: el.clientWidth,
        overflowPx: el.scrollWidth - el.clientWidth,
      });
    }
  }

  const smallTargets = [];
  for (const el of document.querySelectorAll('a, button, input, select, textarea, summary')) {
    if (skipped(el)) continue;
    if (el.closest('[inert]')) continue;
    if (el.matches('input[type="checkbox"], input[type="radio"]') && el.closest('label')) continue; // the label is the target
    const r = el.getBoundingClientRect();
    if (r.width < 24 || r.height < 24) {
      smallTargets.push({ el: describe(el), text: textOf(el) || el.getAttribute('aria-label') || '', width: +r.width.toFixed(1), height: +r.height.toFixed(1) });
    }
  }

  const header = document.querySelector('body > div header, header');
  const h1 = document.querySelector('main h1');
  const hr = header.getBoundingClientRect();
  const h1r = h1.getBoundingClientRect();
  const slot = document.querySelector('main section[aria-labelledby="hero-title"] figure > div.aspect-square');
  const sr = slot ? slot.getBoundingClientRect() : null;
  const rect = (r) => r && { top: +r.top.toFixed(1), bottom: +r.bottom.toFixed(1), left: +r.left.toFixed(1), right: +r.right.toFixed(1), width: +r.width.toFixed(1), height: +r.height.toFixed(1) };

  return {
    doc,
    viewportHeight: window.innerHeight,
    overflowingText,
    headingOverflow,
    smallTargets,
    header: rect(hr),
    h1: rect(h1r),
    slot: rect(sr),
  };
}

/*
 * Known defects (docs/QA_REPORT.md). Each entry marks one check at one
 * viewport and route as an expected failure. When a fix lands, Playwright
 * reports "expected to fail, but passed": delete the entry then.
 */
// DEF-02 to DEF-06 were fixed after the first QA pass (docs/QA_REPORT.md,
// "Re-test"). Add entries only for new, documented defects, e.g.
// layout: { '320x800 /solutions': 'DEF-xx: …' }.
const KNOWN = { layout: {}, headings: {}, landscape: {} };
const knownFail = (group, key) => {
  const reason = KNOWN[group][key];
  if (reason) test.fail(true, reason);
};

for (const vp of VIEWPORTS) {
  const size = `${vp.width}x${vp.height}`;
  test.describe(size, () => {
    test.use({ viewport: { width: vp.width, height: vp.height }, hasTouch: Boolean(vp.phone), isMobile: Boolean(vp.phone) });

    for (const route of ROUTES) {
      test(`layout ${route.path}`, async ({ page }, testInfo) => {
        knownFail('layout', `${size} ${route.path}`);
        await open(page, route.path);
        const m = await page.evaluate(measureLayout);
        await attachJson(testInfo, 'layout.json', m);

        expect.soft(m.doc.scrollWidth, 'no horizontal overflow (scrollWidth <= clientWidth + 1)').toBeLessThanOrEqual(m.doc.clientWidth + 1);
        expect.soft(m.overflowingText, 'text elements extending past the viewport').toEqual([]);
        expect.soft(m.header.bottom, 'header must not overlap the h1 on load').toBeLessThanOrEqual(m.h1.top + 0.5);

        // WCAG 2.2 SC 2.5.8 (24x24 minimum). Reported as an annotation; fails only if offenders are many.
        if (m.smallTargets.length) {
          testInfo.annotations.push({ type: 'small-targets', description: JSON.stringify(m.smallTargets) });
        }
        expect.soft(m.smallTargets.length, `targets under 24x24: ${JSON.stringify(m.smallTargets)}`).toBeLessThanOrEqual(3);

        if (route.path === '/' && vp.phone) {
          expect(m.slot, 'camera slot present').not.toBeNull();
          expect.soft(m.slot.left, 'camera slot inside viewport (left)').toBeGreaterThanOrEqual(0);
          expect.soft(m.slot.right, 'camera slot inside viewport (right)').toBeLessThanOrEqual(m.doc.clientWidth);
          expect.soft(m.slot.top, 'camera slot below the header').toBeGreaterThanOrEqual(m.header.bottom);
          expect.soft(m.slot.bottom, 'camera slot above the h1').toBeLessThanOrEqual(m.h1.top);
          expect.soft(m.slot.bottom, 'camera slot fully inside the first viewport').toBeLessThanOrEqual(m.viewportHeight);
        }
      });

      test(`headings fit ${route.path}`, async ({ page }, testInfo) => {
        knownFail('headings', `${size} ${route.path}`);
        await open(page, route.path);
        const m = await page.evaluate(measureLayout);
        await attachJson(testInfo, 'headings.json', m.headingOverflow);
        expect(m.headingOverflow, 'h1/h2 lines wider than their container (scrollWidth > clientWidth + 2)').toEqual([]);
      });
    }
  });
}

const LANDSCAPE = [
  { width: 844, height: 390 },
  { width: 667, height: 375 },
];

for (const vp of LANDSCAPE) {
  test.describe(`phone landscape ${vp.width}x${vp.height}`, () => {
    test.use({ viewport: vp, hasTouch: true, isMobile: true });
    for (const path of ['/', '/leadership']) {
      test(`overflow and h1 visibility ${path}`, async ({ page }, testInfo) => {
        knownFail('landscape', `${vp.width}x${vp.height} ${path}`);
        await open(page, path);
        const m = await page.evaluate(measureLayout);
        await attachJson(testInfo, 'layout.json', m);
        expect(m.doc.scrollWidth).toBeLessThanOrEqual(m.doc.clientWidth + 1);
        expect(m.overflowingText).toEqual([]);
        expect(m.headingOverflow).toEqual([]);
        await expect(page.locator('main h1')).toBeVisible();
        expect(m.header.bottom, 'header must not overlap the h1').toBeLessThanOrEqual(m.h1.top + 0.5);
        expect(m.h1.top, 'h1 starts inside the first viewport').toBeLessThan(m.viewportHeight);
        if (path === '/') {
          // In phone landscape the camera sits beside the headline (`short:` layout),
          // so it must clear the h1 either vertically or horizontally.
          expect(m.slot.top, 'camera slot below the header').toBeGreaterThanOrEqual(m.header.bottom);
          expect(m.slot.right, 'camera slot inside the viewport').toBeLessThanOrEqual(m.doc.clientWidth + 1);
          const clear = m.slot.bottom <= m.h1.top || m.slot.left >= m.h1.right || m.slot.right <= m.h1.left;
          expect(clear, `camera slot must not overlap the h1: ${JSON.stringify({ slot: m.slot, h1: m.h1 })}`).toBe(true);
        }
      });
    }
  });
}
