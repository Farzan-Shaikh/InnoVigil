// Final refinement round (client brief, December 2026): regression checks for the
// navigation icons, the removed custom cursor, the full solutions and industries
// inventory after the content restructure, and the camera still never showing on
// another route with the static stage. WebGL camera checks (route visibility per
// frame, pointer tracking, touch drag) are in webgl.spec.js.
import { test, expect } from '@playwright/test';
import { ROUTES, open, waitForTransition } from './helpers.js';
import { menuNav } from '../../src/content/navigation.js';
import { solutions } from '../../src/content/solutions.js';
import { industries } from '../../src/content/industries.js';
import { industriesPage } from '../../src/content/pages.js';

/** Icon facts for every link in `scope`: icon name, rendered size, aria-hidden. */
function iconFacts(scope) {
  return [...document.querySelectorAll(`${scope} a`)].map((a) => {
    const svgs = a.querySelectorAll('svg');
    const svg = svgs[0];
    const r = svg?.getBoundingClientRect();
    return {
      href: a.getAttribute('href'),
      count: svgs.length,
      icon: svg?.dataset.icon ?? null,
      hidden: svg?.getAttribute('aria-hidden') ?? null,
      size: r ? [Math.round(r.width), Math.round(r.height)] : null,
      name: a.innerText.trim(),
    };
  });
}

test.describe('navigation icons', () => {
  test('desktop header: one outline icon per item, 15–17 px, hidden from assistive technology', async ({ page }) => {
    await open(page, '/about');
    const facts = await page.evaluate(iconFacts, 'header nav[aria-label="Primary"]');
    expect(facts.map((f) => f.href)).toEqual(menuNav.map((n) => n.to));
    expect(facts.map((f) => f.icon)).toEqual(menuNav.map((n) => n.icon));
    for (const f of facts) {
      expect(f.count, `${f.href}: one icon`).toBe(1);
      expect(f.hidden, `${f.href}: aria-hidden`).toBe('true');
      expect(f.size[0], `${f.href}: icon width ${f.size[0]}px`).toBeGreaterThanOrEqual(15);
      expect(f.size[0], `${f.href}: icon width ${f.size[0]}px`).toBeLessThanOrEqual(17);
      expect(f.name, `${f.href}: the label stays the accessible text`).toBe(menuNav.find((n) => n.to === f.href).label);
    }
  });

  test.describe('phone 390x844', () => {
    test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    test('mobile menu: one outline icon per item, 18–20 px, hidden from assistive technology', async ({ page }) => {
      await open(page, '/');
      await page.locator('button[aria-controls="mobile-menu"]').click();
      await expect(page.locator('#mobile-menu')).toBeVisible();
      // The links rise in over ~0.3 s.
      await page.waitForTimeout(800);
      const facts = await page.evaluate(iconFacts, '#mobile-menu nav');
      expect(facts.map((f) => f.icon)).toEqual(menuNav.map((n) => n.icon));
      for (const f of facts) {
        expect(f.count, `${f.href}: one icon`).toBe(1);
        expect(f.hidden, `${f.href}: aria-hidden`).toBe('true');
        expect(f.size[0], `${f.href}: icon width ${f.size[0]}px`).toBeGreaterThanOrEqual(18);
        expect(f.size[0], `${f.href}: icon width ${f.size[0]}px`).toBeLessThanOrEqual(20);
      }
    });
  });
});

test('no custom cursor on any route', async ({ page }) => {
  for (const route of ROUTES) {
    await open(page, route.path);
    await expect(page.locator('[data-cursor-root]'), route.path).toHaveCount(0);
    expect(await page.evaluate(() => getComputedStyle(document.body).cursor), route.path).not.toBe('none');
  }
});

test('Solutions lists all ten solutions, each with its outline icon', async ({ page }) => {
  await open(page, '/solutions');
  for (const s of solutions) {
    const button = page.locator(`#solution-button-${s.id}`);
    await expect(button, s.id).toHaveCount(1);
    await expect(button.locator(`svg[data-icon="${s.icon}"]`), `${s.id} icon`).toHaveAttribute('aria-hidden', 'true');
  }
  await expect(page.locator('[id^="solution-button-"]')).toHaveCount(solutions.length);
  expect(solutions).toHaveLength(10);
});

test('Industries lists all twelve sectors in their three groups; details open on demand and from a link', async ({ page }) => {
  await open(page, '/industries');
  expect(industries).toHaveLength(12);
  const groups = await page.locator('[data-industry-group]').evaluateAll((els) =>
    els.map((g) => ({ id: g.dataset.industryGroup, sectors: [...g.querySelectorAll('article[id]')].map((a) => a.id) })),
  );
  expect(groups).toEqual(industriesPage.groups.map((g) => ({ id: g.id, sectors: g.industries })));
  expect(groups.flatMap((g) => g.sectors).sort()).toEqual(industries.map((i) => i.id).sort());
  // Details start closed (and inert), and open with their button.
  const first = industries[0].id;
  const button = page.locator(`#${first}-details-button`);
  await expect(button).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator(`#${first}-details-panel`)).toHaveAttribute('inert', /.*/);
  await button.scrollIntoViewIfNeeded();
  await button.click();
  await expect(button).toHaveAttribute('aria-expanded', 'true');
  // A deep link opens that sector's card.
  const last = industries[industries.length - 1].id;
  await open(page, `/industries#${last}`);
  await expect(page.locator(`#${last}-details-button`)).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator(`#${last}`)).toBeInViewport({ timeout: 8_000 });
});

test('static stage (?webgl=off): the camera still never shows on another route', async ({ page }) => {
  await open(page, '/', { intro: '0', webgl: 'off' });
  await expect(page.locator('[data-camera-slot="home-hero"] img')).toBeVisible();
  await page.evaluate(() => {
    const log = (window.__stillLog = []);
    const tick = () => {
      const img = document.querySelector('[data-camera-slot] img');
      const r = img?.getBoundingClientRect();
      const shown = Boolean(img && r.width > 0 && getComputedStyle(img).opacity !== '0' && img.checkVisibility());
      // While the transition panel covers the whole viewport nothing under it can be seen
      // (the page being left may stay mounted under it until the next route's chunk loads).
      const panel = document.querySelector('[data-transition-panel]');
      const cs = panel && getComputedStyle(panel);
      const inset = (cs?.clipPath.match(/-?[\d.]+%/g) || ['100%']).map(parseFloat);
      const covered = Boolean(cs && cs.visibility === 'visible' && cs.clipPath.startsWith('inset') && inset.every((v) => v === 0));
      log.push({ path: location.pathname, shown, covered });
      if (log.length < 5000) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  await page.locator('header nav[aria-label="Primary"] a[href="/about"]').click();
  await waitForTransition(page, '/about');
  await page.waitForTimeout(500);
  const log = await page.evaluate(() => window.__stillLog);
  expect(log.some((e) => e.path === '/about')).toBe(true);
  expect(log.filter((e) => e.path !== '/' && e.shown && !e.covered)).toEqual([]);
  await expect(page.locator('[data-camera-slot]')).toHaveCount(0);
});

// Equal prominence: the founders' names sit level wherever the two are side by side,
// whatever their department and experience lines wrap to.
for (const [width, height] of [
  [1024, 768],
  [1280, 800],
  [1366, 768],
  [1920, 1080],
]) {
  test.describe(`Leadership ${width}x${height}`, () => {
    test.use({ viewport: { width, height } });
    test('both founder names start at the same height', async ({ page }) => {
      await open(page, '/leadership');
      const tops = await page.locator('main article[id] h2').evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().top)));
      expect(tops).toHaveLength(2);
      expect(Math.abs(tops[0] - tops[1]), `name tops ${tops.join(' / ')}`).toBeLessThanOrEqual(1);
    });
  });
}
