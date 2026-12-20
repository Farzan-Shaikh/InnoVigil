// Layout integrity across phone, tablet and desktop widths on every route.
import { test, expect } from '@playwright/test';
import { ROUTES, open, attachJson } from './helpers.js';

// Common device viewports (CSS px). Phones get touch and mobile emulation.
const VIEWPORTS = [
  { width: 320, height: 568, phone: true }, // iPhone SE (1st gen)
  { width: 360, height: 740, phone: true }, // small Android
  { width: 375, height: 667, phone: true }, // iPhone SE (2nd/3rd gen)
  { width: 390, height: 844, phone: true }, // iPhone 12–14
  { width: 393, height: 852, phone: true }, // iPhone 15/16, Pixel
  { width: 412, height: 915, phone: true }, // Pixel 7/8, Galaxy S2x
  { width: 414, height: 896, phone: true }, // iPhone 11 / XR
  { width: 430, height: 932, phone: true }, // iPhone Pro Max
  { width: 768, height: 1024 },
  { width: 820, height: 1180 }, // iPad Air
  { width: 1024, height: 768 },
  { width: 1280, height: 800 },
  { width: 1366, height: 768 },
  { width: 1440, height: 900 },
  { width: 1536, height: 864 },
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
    // Words are nowrap inline-blocks in BinaryReveal, so a word wider than the column shows up here.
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

  /*
   * Words broken across lines, or wider than their heading. Each word of each
   * visible text node gets a DOM Range: its client rects must share one line,
   * and stay inside the heading box (masked reveals would otherwise hide a
   * word that does not fit). Absolutely positioned text (BinaryReveal digit
   * overlays) and .sr-only copies are ignored.
   */
  const brokenWords = [];
  const headingSelector = 'main h1, main h2, main h3, main h4, main .type-display, main .type-heading, footer h2';
  for (const h of document.querySelectorAll(headingSelector)) {
    if (skipped(h)) continue;
    const box = h.getBoundingClientRect();
    const walker = document.createTreeWalker(h, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const parent = node.parentElement;
      if (!parent || parent.closest('.sr-only') || getComputedStyle(parent).position === 'absolute') continue;
      const text = node.textContent;
      for (const m of text.matchAll(/\S+/g)) {
        if (m[0].length < 2) continue;
        const range = document.createRange();
        range.setStart(node, m.index);
        range.setEnd(node, m.index + m[0].length);
        const rects = [...range.getClientRects()].filter((r) => r.width > 0.5);
        if (!rects.length) continue;
        const tops = rects.map((r) => r.top);
        const lines = Math.max(...tops) - Math.min(...tops);
        const right = Math.max(...rects.map((r) => r.right));
        const left = Math.min(...rects.map((r) => r.left));
        if (lines > 2 || right > box.right + 1.5 || left < box.left - 1.5) {
          brokenWords.push({
            heading: describe(h),
            word: m[0],
            broken: lines > 2,
            overflow: Math.round(Math.max(right - box.right, box.left - left)),
          });
        }
      }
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
  const slot = document.querySelector('main section[aria-labelledby="hero-title"] [data-camera-slot="home-hero"]');
  const sr = slot ? slot.getBoundingClientRect() : null;
  const cta = document.querySelector('main section[aria-labelledby="hero-title"] [data-cta="primary"]');
  // The CTA may still be lifted by its reveal transform; the layout position is what counts.
  const ctaRect = cta
    ? (() => {
        const r = cta.getBoundingClientRect();
        const t = new DOMMatrixReadOnly(getComputedStyle(cta.parentElement).transform);
        return { top: r.top - t.m42, bottom: r.bottom - t.m42, left: r.left, right: r.right };
      })()
    : null;
  const rect = (r) => r && { top: +r.top.toFixed(1), bottom: +r.bottom.toFixed(1), left: +r.left.toFixed(1), right: +r.right.toFixed(1), width: +r.width.toFixed(1), height: +r.height.toFixed(1) };

  return {
    doc,
    viewportHeight: window.innerHeight,
    overflowingText,
    headingOverflow,
    brokenWords,
    smallTargets,
    header: rect(hr),
    h1: rect(h1r),
    slot: rect(sr),
    cta: ctaRect && { top: +ctaRect.top.toFixed(1), bottom: +ctaRect.bottom.toFixed(1), left: +ctaRect.left.toFixed(1), right: +ctaRect.right.toFixed(1) },
  };
}

const overlaps = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

/*
 * Known defects (docs/QA_REPORT.md). Each entry marks one check at one
 * viewport and route as an expected failure. When a fix lands, Playwright
 * reports "expected to fail, but passed": delete the entry then.
 * Example: layout: { '320x568 /solutions': 'DEF-xx: …' }.
 */
const KNOWN = { layout: {}, landscape: {} };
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
        expect.soft(m.headingOverflow, 'h1/h2 lines wider than their container (scrollWidth > clientWidth + 2)').toEqual([]);
        expect.soft(m.brokenWords, 'heading words broken across lines or wider than the heading').toEqual([]);

        // WCAG 2.2 SC 2.5.8 (24x24 minimum). Reported as an annotation; fails only if offenders are many.
        if (m.smallTargets.length) {
          testInfo.annotations.push({ type: 'small-targets', description: JSON.stringify(m.smallTargets) });
        }
        expect.soft(m.smallTargets.length, `targets under 24x24: ${JSON.stringify(m.smallTargets)}`).toBeLessThanOrEqual(3);

        if (route.path === '/' && vp.phone) {
          expect(m.slot, 'camera slot present').not.toBeNull();
          expect(m.cta, 'primary call to action present').not.toBeNull();
          expect.soft(m.slot.left, 'camera slot inside viewport (left)').toBeGreaterThanOrEqual(0);
          expect.soft(m.slot.right, 'camera slot inside viewport (right)').toBeLessThanOrEqual(m.doc.clientWidth);
          expect.soft(m.slot.top, 'camera slot below the header').toBeGreaterThanOrEqual(m.header.bottom);
          expect.soft(m.slot.bottom, 'camera slot above the h1').toBeLessThanOrEqual(m.h1.top);
          expect.soft(m.slot.bottom, 'camera slot fully inside the first viewport').toBeLessThanOrEqual(m.viewportHeight);
          expect.soft(overlaps(m.slot, m.cta), 'camera slot clear of the primary call to action').toBe(false);
          expect.soft(m.cta.top, 'primary call to action starts within 1.25 viewport heights').toBeLessThanOrEqual(m.viewportHeight * 1.25);
        }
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
        expect(m.brokenWords).toEqual([]);
        await expect(page.locator('main h1')).toBeVisible();
        expect(m.header.bottom, 'header must not overlap the h1').toBeLessThanOrEqual(m.h1.top + 0.5);
        expect(m.h1.top, 'h1 starts inside the first viewport').toBeLessThan(m.viewportHeight);
        if (path === '/') {
          // In phone landscape the camera sits beside the headline (`short:` layout),
          // so it must clear the h1 and the primary call to action.
          expect(m.slot.top, 'camera slot below the header').toBeGreaterThanOrEqual(m.header.bottom);
          expect(m.slot.right, 'camera slot inside the viewport').toBeLessThanOrEqual(m.doc.clientWidth + 1);
          const clear = m.slot.bottom <= m.h1.top || m.slot.left >= m.h1.right || m.slot.right <= m.h1.left;
          expect(clear, `camera slot must not overlap the h1: ${JSON.stringify({ slot: m.slot, h1: m.h1 })}`).toBe(true);
          expect(overlaps(m.slot, m.cta), `camera slot must not overlap the primary CTA: ${JSON.stringify({ slot: m.slot, cta: m.cta })}`).toBe(false);
          expect(m.cta.top, 'primary call to action starts within 1.25 viewport heights').toBeLessThanOrEqual(m.viewportHeight * 1.25);
        }
      });
    }
  });
}

/*
 * Home hero first screen (client brief): on short laptops the headline, the
 * introduction, both actions and the camera are all visible without scrolling;
 * on a 390 × 844 phone the camera sits above the copy and the primary action is
 * on the first screen. Positions are layout positions (reveal transforms undone).
 */
function heroBoxes() {
  const hero = document.querySelector('main section[aria-labelledby="hero-title"]');
  const box = (el) => {
    if (!el) return null;
    const r = el.getBoundingClientRect();
    const t = new DOMMatrixReadOnly(getComputedStyle(el.closest('[style*="transform"]') || el).transform);
    return { top: r.top - t.m42, bottom: r.bottom - t.m42, left: r.left, right: r.right };
  };
  return {
    vh: window.innerHeight,
    vw: document.documentElement.clientWidth,
    header: document.querySelector('header').getBoundingClientRect().bottom,
    h1: box(hero.querySelector('h1')),
    lede: box(hero.querySelector('p')),
    primary: box(hero.querySelector('[data-cta="primary"]')),
    secondary: box(hero.querySelector('[data-cta="secondary"]')),
    camera: box(hero.querySelector('[data-camera-slot="home-hero"]')),
  };
}

for (const vp of [
  { width: 1366, height: 768 },
  { width: 1536, height: 776 },
  { width: 1440, height: 900 },
]) {
  test.describe(`home hero first screen ${vp.width}x${vp.height}`, () => {
    test.use({ viewport: vp });
    test('headline, introduction, both actions and the camera fit without scrolling; text left, camera right', async ({ page }, testInfo) => {
      await open(page, '/');
      const m = await page.evaluate(heroBoxes);
      await attachJson(testInfo, 'hero.json', m);
      for (const k of ['h1', 'lede', 'primary', 'secondary', 'camera']) {
        expect(m[k].top, `${k} below the header`).toBeGreaterThanOrEqual(m.header - 0.5);
        expect(m[k].bottom, `${k} inside the first screen`).toBeLessThanOrEqual(m.vh);
      }
      // One compact group on the left, the camera on the right.
      expect(m.camera.left, 'camera right of the text group').toBeGreaterThan(Math.max(m.h1.right, m.lede.right));
      expect(m.primary.top - m.h1.bottom, 'actions close to the headline').toBeLessThan(220);
    });
  });
}

test.describe('home hero first screen, phone 390x844', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  test('the camera above the copy, the headline, introduction and primary action on the first screen', async ({ page }) => {
    await open(page, '/');
    const m = await page.evaluate(heroBoxes);
    expect(m.camera.top).toBeGreaterThanOrEqual(m.header - 0.5);
    expect(m.camera.bottom).toBeLessThanOrEqual(m.h1.top);
    // No giant empty band between the camera and the headline.
    expect(m.h1.top - m.camera.bottom).toBeLessThan(48);
    expect(m.primary.bottom, 'primary action on the first screen').toBeLessThanOrEqual(m.vh);
    expect(m.lede.bottom).toBeLessThanOrEqual(m.primary.top);
  });
});

// Final round: on phones the camera sits upper right (an asymmetric composition), its
// slot centred at ~58–62 % of the width and kept inside the viewport.
for (const [width, height] of [
  [320, 568],
  [360, 740],
  [375, 667],
  [390, 844],
  [412, 915],
  [430, 932],
]) {
  test.describe(`home hero camera placement, phone ${width}x${height}`, () => {
    test.use({ viewport: { width, height }, isMobile: true, hasTouch: true });
    test('the camera slot sits right of centre, inside the viewport', async ({ page }) => {
      await open(page, '/');
      const r = await page.locator('main section[aria-labelledby="hero-title"] [data-camera-slot="home-hero"]').boundingBox();
      const centre = (r.x + r.width / 2) / width;
      expect(centre, `slot centre at ${(centre * 100).toFixed(1)} % of the width`).toBeGreaterThan(0.55);
      expect(centre, `slot centre at ${(centre * 100).toFixed(1)} % of the width`).toBeLessThan(0.66);
      expect(r.x, 'slot left edge inside the viewport').toBeGreaterThanOrEqual(0);
      expect(r.x + r.width, 'slot right edge inside the viewport').toBeLessThanOrEqual(width + 0.5);
    });
  });
}
