// Shared helpers for the InnoVigil end-to-end suite.
import { expect } from '@playwright/test';

/*
 * Route inventory. Titles mirror src/content/seo.js (that module reads
 * import.meta.env, so it cannot be imported into Node directly). If seo.js
 * changes, update these strings; the routes spec will flag the mismatch.
 */
export const ROUTES = [
  {
    path: '/',
    slug: 'home',
    title: 'InnoVigil Technologies — Innovation Meets Vigilance',
    h1: 'Integrated security and surveillance.',
    description: /^Electronic security, surveillance and system integration: CCTV/,
  },
  { path: '/about', slug: 'about', title: 'About — InnoVigil Technologies', h1: 'Innovation meets vigilance.', description: /^About InnoVigil Technologies/ },
  {
    path: '/solutions',
    slug: 'solutions',
    title: 'Security solutions — InnoVigil Technologies',
    h1: 'Designed, installed, supported.',
    description: /^CCTV surveillance, access control/,
  },
  {
    path: '/industries',
    slug: 'industries',
    title: 'Industries — InnoVigil Technologies',
    h1: 'Every site has its own risks.',
    description: /^How integrated security applies/,
  },
  {
    path: '/leadership',
    slug: 'leadership',
    title: 'Leadership — InnoVigil Technologies',
    h1: 'Led by its founders.',
    description: /^Meet the founders and directors/,
  },
  { path: '/contact', slug: 'contact', title: 'Contact — InnoVigil Technologies', h1: 'Contact InnoVigil.', description: /^Contact InnoVigil Technologies/ },
  {
    path: '/this-page-does-not-exist',
    slug: '404',
    title: 'Page not found — InnoVigil Technologies',
    h1: 'Page not found.',
    description: /^The page you were looking for/,
  },
];

export const PRIMARY_NAV = [
  { to: '/about', label: 'About' },
  { to: '/solutions', label: 'Solutions' },
  { to: '/industries', label: 'Industries' },
  { to: '/leadership', label: 'Leadership' },
  { to: '/contact', label: 'Contact' },
];

/** Adds query parameters to a path, keeping any #hash at the end. */
export function withQuery(path, query = { intro: '0' }) {
  const [base, hash] = path.split('#');
  const [p, existing] = base.split('?');
  const params = new URLSearchParams(existing || '');
  for (const [k, v] of Object.entries(query)) if (!params.has(k)) params.set(k, v);
  const qs = params.toString();
  return `${p}${qs ? `?${qs}` : ''}${hash ? `#${hash}` : ''}`;
}

// Benign messages from software GL / GPU drivers that are not application errors.
const BENIGN = [
  /GL Driver Message/i,
  /GPU stall due to ReadPixels/i,
  /\[\.WebGL-[^\]]*\]/i,
  /Automatic fallback to software WebGL/i,
  /swiftshader/i,
  /WebGL: too many errors/i,
];

/** Collects uncaught page errors and console errors (minus known GPU noise). */
export function trackErrors(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (msg) => {
    if (msg.type() !== 'error') return;
    const text = msg.text();
    if (BENIGN.some((re) => re.test(text))) return;
    const loc = msg.location();
    errors.push(`console.error: ${text}${loc?.url ? ` (${loc.url}:${loc.lineNumber})` : ''}`);
  });
  page.on('requestfailed', (req) => {
    const failure = req.failure()?.errorText || '';
    // Aborted prefetches during navigation are not defects.
    if (/ERR_ABORTED/.test(failure)) return;
    errors.push(`requestfailed: ${req.url()} ${failure}`);
  });
  page.on('response', (res) => {
    if (res.status() >= 400 && new URL(res.url()).origin === APP_ORIGIN) errors.push(`http ${res.status()}: ${res.url()}`);
  });
  return errors;
}

export const APP_ORIGIN = new URL(process.env.QA_BASE_URL || 'http://localhost:4173').origin;

/** Selector for the startup overlay (role=status, fixed, z-100). */
export const STARTUP_OVERLAY = 'div.fixed[role="status"]';

/*
 * Site typefaces (src/styles/index.css): Manrope for headlines and headings,
 * Inter for everything else. Each is one variable Latin file, so loading one
 * weight loads the whole face.
 */
export const DISPLAY_FONT = 'Manrope Variable';
export const TEXT_FONT = 'Inter Variable';
export const SITE_FONT_LOADS = [`400 16px "${TEXT_FONT}"`, `600 16px "${TEXT_FONT}"`, `680 16px "${DISPLAY_FONT}"`, `620 16px "${DISPLAY_FONT}"`];

/** Waits until the app has handed over: no intro, an h1 in main, fonts loaded. */
export async function waitForApp(page, { timeout = 15_000 } = {}) {
  await page.waitForFunction(
    () => !document.documentElement.dataset.intro && document.querySelector('main#main h1') && !document.querySelector('div.fixed[role="status"]'),
    null,
    { timeout },
  );
  // fonts.ready alone can resolve before a lazy route has requested its faces,
  // so load the site faces explicitly (measurements with the fallback font are wrong).
  await page.evaluate(async (faces) => {
    if (!document.fonts) return;
    await Promise.all(faces.map((f) => document.fonts.load(f)));
    await document.fonts.ready;
  }, SITE_FONT_LOADS);
  // Two frames so ResizeObserver / layout effects settle.
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
}

/** Navigates with ?intro=0 (unless overridden) and waits for the app. */
export async function open(page, path, query = { intro: '0' }) {
  const response = await page.goto(withQuery(path, query), { waitUntil: 'load' });
  await waitForApp(page);
  return response;
}

/** Accessible text of the page h1 (BinaryReveal keeps the real text in .sr-only). */
export async function h1Text(page) {
  return page.evaluate(() => {
    const h1 = document.querySelector('main h1');
    if (!h1) return null;
    const sr = h1.querySelector('.sr-only');
    return (sr ? sr.textContent : h1.textContent).replace(/\s+/g, ' ').trim();
  });
}

/** The route-transition panel (z-index 80). */
export const transitionPanel = (page) => page.locator('div.fixed.z-\\[80\\]');

/** Waits for a TransitionLink navigation to finish (URL updated, panel hidden again). */
export async function waitForTransition(page, expectedPath, { timeout = 15_000 } = {}) {
  await expect(page).toHaveURL(new RegExp(`${expectedPath.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([?#].*)?$`), { timeout });
  await expect
    .poll(async () => transitionPanel(page).evaluate((el) => getComputedStyle(el).visibility), { timeout })
    .toBe('hidden');
  await page.waitForFunction(() => document.querySelector('main#main h1'), null, { timeout });
}

/** Attaches a JSON report to the current test (visible in the HTML report). */
export async function attachJson(testInfo, name, data) {
  await testInfo.attach(name, { body: JSON.stringify(data, null, 2), contentType: 'application/json' });
}

// Full software-GL flag set for ?webgl=force specs (see playwright.config.js for why it is not the default).
export const SWIFTSHADER_ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];

export const SWIFTSHADER_NOTE =
  'Headless Chromium renders WebGL with SwiftShader (software). The app treats it as no-WebGL unless ?webgl=force.';

export const HANDOVER_LIMIT_MS = 6000;

/**
 * Init script (runs before app code): records, in performance.now() time, when
 * the startup overlay first exists, when its title first shows binary digits,
 * when <html> loses data-intro (hand-over) and when the overlay unmounts.
 */
export function installIntroProbe() {
  window.__intro = { overlayAt: null, digitsAt: null, digitsSample: '', handoverAt: null, unmountAt: null, sawIntroAttr: false };
  const probe = window.__intro;
  const tick = () => {
    const now = performance.now();
    const overlay = document.querySelector('div.fixed[role="status"]');
    if (document.documentElement.dataset.intro === 'playing') probe.sawIntroAttr = true;
    if (overlay && probe.overlayAt === null) probe.overlayAt = now;
    if (overlay && probe.digitsAt === null) {
      const title = overlay.querySelector('[data-binary-reveal]');
      const digits = title ? [...title.querySelectorAll('[data-w] > span:last-child > span')].map((s) => s.textContent).join('') : '';
      if (/[01]/.test(digits)) {
        probe.digitsAt = now;
        probe.digitsSample = digits.slice(0, 24);
      }
    }
    if (probe.sawIntroAttr && probe.handoverAt === null && !document.documentElement.dataset.intro) probe.handoverAt = now;
    if (probe.overlayAt !== null && !overlay && probe.unmountAt === null) probe.unmountAt = now;
    if (probe.unmountAt === null) requestAnimationFrame(tick);
  };
  // The MutationObserver catches the first commit even before the next animation frame.
  const mo = new MutationObserver(() => {
    tick();
    if (probe.unmountAt !== null) mo.disconnect();
  });
  mo.observe(document, { subtree: true, childList: true, attributes: true, characterData: true });
  requestAnimationFrame(tick);
}

/** Reads the values recorded by installIntroProbe plus navigation timing. */
export async function readIntroProbe(page) {
  return page.evaluate(() => {
    const nav = performance.getEntriesByType('navigation')[0];
    return {
      ...window.__intro,
      domContentLoaded: nav?.domContentLoadedEventEnd,
      load: nav?.loadEventEnd,
      fcp: performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? null,
    };
  });
}
