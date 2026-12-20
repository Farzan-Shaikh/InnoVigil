// Route transitions, mobile menu, keyboard entry, deep links and history.
import { test, expect } from '@playwright/test';
import { PRIMARY_NAV, ROUTES, open, h1Text, waitForTransition, trackErrors } from './helpers.js';

const h1For = (path) => ROUTES.find((r) => r.path === path).h1;

test.describe('desktop primary navigation', () => {
  test('each primary link plays the transition, lands on the page and marks itself current', async ({ page }) => {
    test.setTimeout(90_000);
    const errors = trackErrors(page);
    await open(page, '/');
    const nav = page.locator('header nav[aria-label="Primary"]');

    for (const item of PRIMARY_NAV) {
      const link = nav.getByRole('link', { name: item.label, exact: true });
      await link.click();
      await waitForTransition(page, item.to);
      expect(await h1Text(page)).toBe(h1For(item.to));
      await expect(nav.locator('a[aria-current="page"]')).toHaveCount(1);
      await expect(nav.locator('a[aria-current="page"]')).toHaveAttribute('href', item.to);
      // Focus is handed to the new page's h1 after the transition, so screen
      // readers announce the page heading rather than just "main".
      await expect
        .poll(() => page.evaluate(() => (document.activeElement?.matches('#main h1') ? 'h1' : document.activeElement?.id || document.activeElement?.tagName)))
        .toBe('h1');
      await expect(page).toHaveTitle(ROUTES.find((r) => r.path === item.to).title);
    }
    expect(errors, errors.join('\n')).toEqual([]);
  });

  test('browser back and forward restore the previous pages', async ({ page }) => {
    await open(page, '/');
    const nav = page.locator('header nav[aria-label="Primary"]');
    await nav.getByRole('link', { name: 'About', exact: true }).click();
    await waitForTransition(page, '/about');
    await nav.getByRole('link', { name: 'Leadership', exact: true }).click();
    await waitForTransition(page, '/leadership');

    await page.goBack();
    await expect(page).toHaveURL(/\/about(\?|$)/);
    await expect.poll(() => h1Text(page)).toBe(h1For('/about'));
    await expect(nav.locator('a[aria-current="page"]')).toHaveAttribute('href', '/about');

    await page.goBack();
    await expect(page).toHaveURL(/localhost:\d+\/(\?.*)?$/);
    await expect.poll(() => h1Text(page)).toBe(h1For('/'));

    await page.goForward();
    await expect(page).toHaveURL(/\/about(\?|$)/);
    await expect.poll(() => h1Text(page)).toBe(h1For('/about'));
  });
});

test.describe('Home link and logo (desktop)', () => {
  const nav = (page) => page.locator('header nav[aria-label="Primary"]');

  test('exactly one Home link, first, with an outlined house icon hidden from assistive technology', async ({ page }) => {
    await open(page, '/about');
    const links = nav(page).getByRole('link');
    await expect(links).toHaveCount(PRIMARY_NAV.length + 1);
    expect(await links.evaluateAll((els) => els.map((a) => a.getAttribute('href')))).toEqual(['/', ...PRIMARY_NAV.map((n) => n.to)]);
    const home = nav(page).getByRole('link', { name: 'Home', exact: true });
    await expect(home).toHaveCount(1);
    await expect(home).toHaveAccessibleName('Home');
    const icon = home.locator('svg[data-icon="home"]');
    await expect(icon).toHaveCount(1);
    await expect(icon).toHaveAttribute('aria-hidden', 'true');
    const facts = await home.evaluate((a) => {
      const svg = a.querySelector('svg').getBoundingClientRect();
      const r = a.getBoundingClientRect();
      return {
        icon: [Math.round(svg.width), Math.round(svg.height)],
        stroke: a.querySelector('svg').getAttribute('stroke'),
        fill: a.querySelector('svg').getAttribute('fill'),
        target: [Math.round(r.width), Math.round(r.height)],
        label: a.innerText.trim(),
      };
    });
    expect(facts.label).toBe('Home');
    expect(facts.icon[0]).toBeGreaterThanOrEqual(15);
    expect(facts.icon[0]).toBeLessThanOrEqual(17);
    expect(facts.stroke).toBe('currentColor');
    expect(facts.fill).toBe('none');
    expect(facts.target[1], 'target height').toBeGreaterThanOrEqual(44);
    // Final round: every primary link carries one outline icon (src/components/ui/Icon.jsx).
    await expect(nav(page).locator('svg')).toHaveCount(PRIMARY_NAV.length + 1);
  });

  test('aria-current marks only the active route, Home included', async ({ page }) => {
    for (const path of ['/', '/about', '/contact', '/this-page-does-not-exist']) {
      await open(page, path);
      const current = await nav(page).locator('a[aria-current="page"]').evaluateAll((els) => els.map((a) => a.getAttribute('href')));
      expect(current, path).toEqual(path === '/this-page-does-not-exist' ? [] : [path]);
    }
    // The active Home link carries the same gold underline as the others.
    await open(page, '/');
    const line = await nav(page)
      .getByRole('link', { name: 'Home', exact: true })
      .evaluate((a) => {
        const cs = getComputedStyle(a.querySelector('span[aria-hidden="true"]'));
        return { color: cs.backgroundColor, scale: cs.scale };
      });
    expect(line.color).toBe('rgb(212, 164, 55)');
    expect(line.scale === 'none' || line.scale.startsWith('1')).toBe(true);
  });

  test('Home and the logo both go home; Home on a scrolled home page returns to the top', async ({ page }) => {
    await open(page, '/solutions');
    const logo = page.locator('header a[aria-label="InnoVigil Technologies, home"]');
    await expect(logo).toHaveAttribute('href', '/');
    await logo.click();
    await waitForTransition(page, '/');
    expect(await h1Text(page)).toBe(h1For('/'));

    await nav(page).getByRole('link', { name: 'About', exact: true }).click();
    await waitForTransition(page, '/about');
    await nav(page).getByRole('link', { name: 'Home', exact: true }).click();
    await waitForTransition(page, '/');
    expect(await h1Text(page)).toBe(h1For('/'));

    // Scrolled down the home page, Home scrolls back up (no route change).
    await page.mouse.move(700, 450);
    for (let i = 0; i < 6; i += 1) await page.mouse.wheel(0, 600);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(1500);
    // The header hides while scrolling down; a link inside it can still be activated.
    await nav(page).getByRole('link', { name: 'Home', exact: true }).evaluate((a) => a.click());
    await expect.poll(() => page.evaluate(() => window.scrollY), { timeout: 8_000 }).toBeLessThan(5);
    await expect(page).toHaveURL(/localhost:\d+\/(\?.*)?$/);
  });

  test('keyboard: Tab reaches the logo, then Home, then the primary links in order; Enter follows Home', async ({ page }) => {
    await open(page, '/leadership');
    await page.keyboard.press('Tab'); // skip link
    const order = [];
    for (let i = 0; i < PRIMARY_NAV.length + 2; i += 1) {
      await page.keyboard.press('Tab');
      order.push(await page.evaluate(() => document.activeElement?.getAttribute('href')));
    }
    expect(order).toEqual(['/', '/', ...PRIMARY_NAV.map((n) => n.to)]);
    // Focus is visible on the Home link (outline from :focus-visible).
    await page.keyboard.press('Shift+Tab');
    for (let i = 0; i < PRIMARY_NAV.length - 1; i += 1) await page.keyboard.press('Shift+Tab');
    const focused = await page.evaluate(() => ({ href: document.activeElement?.getAttribute('href'), text: document.activeElement?.innerText.trim(), outline: getComputedStyle(document.activeElement).outlineStyle }));
    expect(focused).toMatchObject({ href: '/', text: 'Home' });
    expect(focused.outline).not.toBe('none');
    await page.keyboard.press('Enter');
    await waitForTransition(page, '/');
    expect(await h1Text(page)).toBe(h1For('/'));
  });

  for (const width of [768, 820, 900, 1024]) {
    test(`at ${width} px the header keeps the logo and every link on one row`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await open(page, '/');
      const m = await page.evaluate(() => {
        const header = document.querySelector('header');
        const links = [...header.querySelectorAll('nav[aria-label="Primary"] a')].map((a) => a.getBoundingClientRect());
        // The logo variant drawn at this width (the phone crest is display:none from 768 px).
        const logoBox = [...header.querySelectorAll('a[aria-label="InnoVigil Technologies, home"] > *')]
          .map((el) => el.getBoundingClientRect())
          .find((r) => r.width > 0);
        return {
          tops: links.map((r) => Math.round(r.top)),
          lastRight: Math.max(...links.map((r) => r.right)),
          firstLeft: Math.min(...links.map((r) => r.left)),
          vw: document.documentElement.clientWidth,
          logoRight: logoBox?.right ?? 0,
          logoH: logoBox?.height ?? 0,
          menuButton: getComputedStyle(header.querySelector('[aria-controls="mobile-menu"]')).display,
        };
      });
      expect(m.menuButton, 'desktop navigation, not the menu button').toBe('none');
      expect(new Set(m.tops).size, `links on one row: ${m.tops.join(', ')}`).toBe(1);
      expect(m.lastRight).toBeLessThanOrEqual(m.vw);
      expect(m.firstLeft, 'links clear of the logo').toBeGreaterThan(m.logoRight + 12);
      expect(m.logoH, 'logo keeps its height').toBeGreaterThanOrEqual(35);
    });
  }
});

test.describe('mobile menu: Home once', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  test('the menu lists Home once, first, and marks the current page', async ({ page }) => {
    await open(page, '/');
    await page.locator('button[aria-controls="mobile-menu"]').click();
    const links = page.locator('#mobile-menu').getByRole('link');
    expect(await links.evaluateAll((els) => els.map((a) => a.getAttribute('href')))).toEqual(['/', ...PRIMARY_NAV.map((n) => n.to)]);
    await expect(page.locator('#mobile-menu').getByRole('link', { name: 'Home', exact: true })).toHaveCount(1);
    await expect(page.locator('#mobile-menu a[aria-current="page"]')).toHaveAttribute('href', '/');
  });
});

test.describe('keyboard', () => {
  test('first Tab focuses the skip link; activating it moves focus to #main', async ({ page }) => {
    await open(page, '/');
    await page.keyboard.press('Tab');
    const focused = await page.evaluate(() => ({ cls: document.activeElement?.className, text: document.activeElement?.textContent?.trim() }));
    expect(focused.cls).toContain('skip-link');
    expect(focused.text).toMatch(/skip to content/i);
    // Visible when focused (it slides into view).
    const box = await page.locator('a.skip-link').boundingBox();
    expect(box.y).toBeGreaterThanOrEqual(0);

    await page.keyboard.press('Enter');
    await expect.poll(() => page.evaluate(() => document.activeElement?.id)).toBe('main');
  });
});

test.describe('mobile menu (390x844, touch)', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test('opens as a dialog, takes focus, closes on Escape and returns focus to the toggle', async ({ page }) => {
    await open(page, '/');
    const toggle = page.locator('button[aria-controls="mobile-menu"]');
    const dialog = page.locator('#mobile-menu');
    await expect(toggle).toBeVisible();
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(dialog).toBeHidden();

    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await expect(dialog).toBeVisible();
    await expect(dialog).toHaveAttribute('role', 'dialog');
    await expect(dialog).toHaveAttribute('aria-modal', 'true');
    await expect.poll(() => page.evaluate(() => Boolean(document.activeElement?.closest('#mobile-menu')))).toBe(true);
    await expect(dialog.getByRole('link')).toHaveCount(6); // Home + 5 primary

    await page.keyboard.press('Escape');
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(dialog).toBeHidden();
    await expect.poll(() => page.evaluate(() => document.activeElement?.getAttribute('aria-controls'))).toBe('mobile-menu');
  });

  test('Tab is trapped inside the open menu (toggle + menu links)', async ({ page }) => {
    await open(page, '/');
    await page.locator('button[aria-controls="mobile-menu"]').click();
    await expect.poll(() => page.evaluate(() => Boolean(document.activeElement?.closest('#mobile-menu')))).toBe(true);
    for (let i = 0; i < 9; i += 1) {
      await page.keyboard.press('Tab');
      const inside = await page.evaluate(
        () => Boolean(document.activeElement?.closest('#mobile-menu')) || document.activeElement?.getAttribute('aria-controls') === 'mobile-menu',
      );
      expect(inside, `focus stayed in the menu after ${i + 1} Tab presses`).toBe(true);
    }
  });

  test('navigating from the menu closes it and lands on the page', async ({ page }) => {
    await open(page, '/');
    await page.locator('button[aria-controls="mobile-menu"]').click();
    await page.locator('#mobile-menu').getByRole('link', { name: 'Solutions' }).click();
    await waitForTransition(page, '/solutions');
    expect(await h1Text(page)).toBe(h1For('/solutions'));
    await expect(page.locator('#mobile-menu')).toBeHidden();
    await expect(page.locator('button[aria-controls="mobile-menu"]')).toHaveAttribute('aria-expanded', 'false');
  });
});

async function expectDeepLinkOpen(page) {
  const button = page.locator('#solution-button-iot');
  await expect(button).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#solution-panel-iot')).not.toHaveAttribute('inert', /.*/);
  // Only one panel open.
  await expect(page.locator('[id^="solution-button-"][aria-expanded="true"]')).toHaveCount(1);
  await expect(button).toBeInViewport({ timeout: 8_000 });
}

test.describe('deep links', () => {
  /*
   * DEF-07: on a direct load the page first renders the Suspense fallback
   * (document 1690 px tall at 1440x900). Lenis keeps that scroll limit (790 px)
   * when Page.jsx calls scrollToElement, so the jump is clamped to 790 px and
   * the item stays ~1370 px below the fold. Native scrolling (reduced motion)
   * lands correctly, see the next test.
   */
  test('/solutions#iot opens the IoT accordion and scrolls it into view (desktop, Lenis)', async ({ page }) => {
    await open(page, '/solutions#iot');
    await expectDeepLinkOpen(page);
  });

  test.describe('reduced motion (native scrolling)', () => {
    test.use({ reducedMotion: 'reduce' });
    test('/solutions#iot opens the IoT accordion and scrolls it into view', async ({ page }) => {
      await open(page, '/solutions#iot');
      await expectDeepLinkOpen(page);
    });
  });

  test.describe('phone 390x844', () => {
    test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    test('/solutions#iot opens the IoT accordion and scrolls it into view', async ({ page }) => {
      await open(page, '/solutions#iot');
      await expectDeepLinkOpen(page);
    });
  });

  test('Industries "Relevant solutions" link navigates to /solutions#id and expands it', async ({ page }) => {
    await open(page, '/industries');
    // Final round: the relevant solutions sit in the sector card's details panel.
    const details = page.locator('#banking-finance-details-button');
    await details.scrollIntoViewIfNeeded();
    await details.click();
    await expect(details).toHaveAttribute('aria-expanded', 'true');
    const link = page.locator('#banking-finance').getByRole('link', { name: 'Intrusion detection' });
    await link.scrollIntoViewIfNeeded();
    await expect(link).toHaveAttribute('href', '/solutions#intrusion-detection');
    await link.click();
    await waitForTransition(page, '/solutions#intrusion-detection');
    await expect(page.locator('#solution-button-intrusion-detection')).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('#solution-button-intrusion-detection')).toBeInViewport({ timeout: 8_000 });
  });

  test('accordion buttons toggle aria-expanded and the panel inert state', async ({ page }) => {
    await open(page, '/solutions');
    const first = page.locator('#solution-button-cctv');
    await expect(first).toHaveAttribute('aria-expanded', 'true'); // first open by default
    const second = page.locator('#solution-button-access-control');
    await second.click();
    await expect(second).toHaveAttribute('aria-expanded', 'true');
    await expect(first).toHaveAttribute('aria-expanded', 'false');
    await expect(page.locator('#solution-panel-cctv')).toHaveAttribute('inert', /.*/);
    await second.click();
    await expect(second).toHaveAttribute('aria-expanded', 'false');
  });
});
