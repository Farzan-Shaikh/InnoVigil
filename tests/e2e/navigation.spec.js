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
    const link = page.locator('#banking-finance').getByRole('link', { name: 'Intrusion Detection' });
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
