// Route-transition state machine (src/components/motion/PageTransition.jsx):
// Back during the cover, rapid retargeting, the mobile menu, the watchdog and
// reduced motion. Runs on the default (static stage) project.
import { test, expect } from '@playwright/test';
import { PRIMARY_NAV, h1Text, open, transitionPanel, waitForTransition } from './helpers.js';

const pathOf = (page) => new URL(page.url()).pathname;

/**
 * Init script: records, in performance.now() time, every URL change, when the
 * panel became visible and when it was hidden again, and how long after the
 * latest URL change the panel was still what a click would hit.
 */
function installPanelProbe() {
  window.__panel = { visibleAt: [], hiddenAt: [], urlAt: [], blockedAfterUrl: 0, everVisible: false };
  const p = window.__panel;
  let lastUrl = location.href;
  let wasVisible = false;
  let visibleSince = 0;
  const loop = () => {
    const now = performance.now();
    if (location.href !== lastUrl) {
      lastUrl = location.href;
      p.urlAt.push(now);
    }
    const el = document.querySelector('[data-transition-panel], div.fixed.z-\\[80\\]');
    if (el) {
      const visible = getComputedStyle(el).visibility === 'visible';
      if (visible && !wasVisible) {
        p.visibleAt.push(now);
        visibleSince = now;
      }
      if (!visible && wasVisible) p.hiddenAt.push(now);
      if (visible) p.everVisible = true;
      wasVisible = visible;
      // Only URL changes during this transition count (not the previous route's).
      const urlAt = p.urlAt[p.urlAt.length - 1];
      if (visible && urlAt > visibleSince) {
        const hit = document.elementFromPoint(innerWidth / 2, innerHeight / 2);
        if (hit && el.contains(hit)) p.blockedAfterUrl = Math.max(p.blockedAfterUrl, now - urlAt);
      }
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

const panelHidden = (page) => transitionPanel(page).evaluate((el) => getComputedStyle(el).visibility === 'hidden');

/** Clicks a primary-nav link through the DOM (works while the header is hidden or covered). */
const clickNav = (page, href) => page.evaluate((h) => document.querySelector(`header nav a[href="${h}"]`).click(), href);

/** Delays a lazily loaded route chunk (e.g. 'Solutions') by `ms`. */
const slowChunk = (page, name, ms) =>
  page.route(new RegExp(`/assets/${name}-[^/]*\\.js$`), async (route) => {
    await new Promise((r) => setTimeout(r, ms));
    await route.continue();
  });

/** The page at `path` is shown: URL, an h1 in main, no panel. Returns the h1 text. */
async function expectLanded(page, path) {
  await expect.poll(() => pathOf(page), { timeout: 8_000 }).toBe(path);
  await expect.poll(() => panelHidden(page), { timeout: 8_000 }).toBe(true);
  await expect.poll(() => h1Text(page), { timeout: 8_000 }).toBeTruthy();
  return h1Text(page);
}

test.describe('route transitions', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(installPanelProbe);
  });

  test('Back while the panel covers the page: panel gone within ~1 s, URL is the previous page', async ({ page }) => {
    await open(page, '/');
    const homeH1 = await h1Text(page);
    await clickNav(page, '/about');
    await waitForTransition(page, '/about');

    // Start a transition and press Back as soon as the panel is moving in.
    await page.evaluate(
      () =>
        new Promise((resolve) => {
          document.querySelector('header nav a[href="/solutions"]').click();
          const wait = () => {
            const el = document.querySelector('[data-transition-panel], div.fixed.z-\\[80\\]');
            if (getComputedStyle(el).visibility === 'visible') {
              window.__backAt = performance.now();
              history.back();
              resolve();
            } else requestAnimationFrame(wait);
          };
          wait();
        }),
    );
    expect(await expectLanded(page, '/')).toBe(homeH1);
    const t = await page.evaluate(() => ({ back: window.__backAt, hidden: window.__panel.hiddenAt.at(-1) }));
    expect(t.hidden - t.back, 'ms from Back to a hidden panel').toBeLessThan(1000);
    // No stray navigation afterwards: the URL stays on the previous page.
    await page.waitForTimeout(900);
    expect(pathOf(page)).toBe('/');
    expect(await panelHidden(page)).toBe(true);
  });

  test('Back while the panel holds over a slow page: uncovered quickly, previous page restored', async ({ page }) => {
    await slowChunk(page, 'Solutions', 4_000);
    await open(page, '/');
    await clickNav(page, '/about');
    await waitForTransition(page, '/about');
    const aboutH1 = await h1Text(page);
    await clickNav(page, '/solutions');
    await expect.poll(() => pathOf(page), { timeout: 5_000 }).toBe('/solutions');
    expect(await panelHidden(page), 'panel holds while the page loads').toBe(false);
    const backAt = await page.evaluate(() => {
      history.back();
      return performance.now();
    });
    expect(await expectLanded(page, '/about')).toBe(aboutH1);
    const hiddenAt = await page.evaluate(() => window.__panel.hiddenAt.at(-1));
    expect(hiddenAt - backAt, 'ms from Back to a hidden panel').toBeLessThan(1000);
  });

  test('two rapid clicks land on the latest target, with one history entry and no panel left', async ({ page }) => {
    await open(page, '/');
    await page.evaluate(
      () =>
        new Promise((resolve) => {
          document.querySelector('header nav a[href="/about"]').click();
          setTimeout(() => {
            document.querySelector('header nav a[href="/solutions"]').click();
            resolve();
          }, 120);
        }),
    );
    await waitForTransition(page, '/solutions');
    await expectLanded(page, '/solutions');
    await page.waitForTimeout(600);
    expect(pathOf(page)).toBe('/solutions');
    expect(await panelHidden(page)).toBe(true);
    // The intermediate destination never became a history entry.
    await page.goBack();
    await expect.poll(() => pathOf(page)).toBe('/');
  });

  test('a click while the panel holds retargets to the new destination', async ({ page }) => {
    await slowChunk(page, 'Industries', 1_500);
    await open(page, '/');
    await clickNav(page, '/industries');
    await expect.poll(() => pathOf(page), { timeout: 5_000 }).toBe('/industries');
    await clickNav(page, '/contact');
    await expectLanded(page, '/contact');
    await page.waitForTimeout(600);
    expect(pathOf(page)).toBe('/contact');
    // The held page was replaced, not stacked.
    await page.goBack();
    await expect.poll(() => pathOf(page)).toBe('/');
  });

  test('the panel never blocks the page for more than ~1.2 s after the route settles (every primary link)', async ({ page }) => {
    test.setTimeout(90_000);
    await open(page, '/');
    const seen = new Set();
    for (const item of PRIMARY_NAV) {
      await clickNav(page, item.to);
      await waitForTransition(page, item.to);
      seen.add(await expectLanded(page, item.to));
    }
    expect(seen.size, 'each route shows its own h1').toBe(PRIMARY_NAV.length);
    const p = await page.evaluate(() => window.__panel);
    expect(p.visibleAt.length).toBe(PRIMARY_NAV.length);
    expect(p.blockedAfterUrl, 'ms the panel blocked the page after the URL changed').toBeLessThanOrEqual(1250);
  });

  test('the watchdog uncovers a page that has not reported ready after ~1.2 s', async ({ page }) => {
    await slowChunk(page, 'Leadership', 6_000);
    await open(page, '/');
    await clickNav(page, '/leadership');
    await expect.poll(() => pathOf(page), { timeout: 5_000 }).toBe('/leadership');
    await expect.poll(() => panelHidden(page), { timeout: 3_000 }).toBe(true);
    const p = await page.evaluate(() => window.__panel);
    expect(p.blockedAfterUrl, 'ms the panel blocked the page after the URL changed').toBeLessThanOrEqual(1300);
    expect(p.hiddenAt.at(-1) - p.urlAt.at(-1), 'hidden (reveal finished) after the URL changed').toBeLessThan(2000);
    // The late page still arrives.
    await expect.poll(() => h1Text(page), { timeout: 10_000 }).toBeTruthy();
  });

  test.describe('reduced motion', () => {
    test.use({ reducedMotion: 'reduce' });
    test('switches routes instantly, without the panel', async ({ page }) => {
      await open(page, '/');
      const t0 = await page.evaluate(() => performance.now());
      await clickNav(page, '/about');
      await expectLanded(page, '/about');
      const p = await page.evaluate(() => window.__panel);
      expect(p.everVisible, 'panel never shown').toBe(false);
      expect(p.urlAt[0] - t0, 'ms until the URL changed').toBeLessThan(300);
    });
  });
});

test.describe('route transitions on a phone (390x844, touch)', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test('navigating from the mobile menu lands on the page with no panel or menu left', async ({ page }) => {
    await page.addInitScript(installPanelProbe);
    await open(page, '/');
    await page.locator('button[aria-controls="mobile-menu"]').click();
    await page.locator('#mobile-menu').getByRole('link', { name: 'Industries' }).click();
    await waitForTransition(page, '/industries');
    await expectLanded(page, '/industries');
    await expect(page.locator('#mobile-menu')).toBeHidden();
    // The page is interactive again: the centre of the screen hits page content.
    const hitsPage = await page.evaluate(() => Boolean(document.elementFromPoint(innerWidth / 2, innerHeight / 2)?.closest('#main')));
    expect(hitsPage).toBe(true);
    // And the menu works again for the next navigation.
    await page.locator('button[aria-controls="mobile-menu"]').click();
    await page.locator('#mobile-menu').getByRole('link', { name: 'Home' }).click();
    await waitForTransition(page, '/');
    await expectLanded(page, '/');
  });
});
