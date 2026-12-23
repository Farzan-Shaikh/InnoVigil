// Cross-engine checks for the December 2026 refinement round (WebKit desktop and
// iPhone profile, Firefox desktop): the Solutions accordion keeps a clicked
// header in place, Home appears once per menu, the founder names, and the fonts.
// Engine emulation, not physical devices.
import { test, expect } from '@playwright/test';
import { open } from '../e2e/helpers.js';

/** Resolves once no accordion panel animates and scrollY has held for a few frames. */
async function settle(page) {
  await page.waitForFunction(
    () =>
      new Promise((resolve) => {
        let last = window.scrollY;
        let still = 0;
        const tick = () => {
          const moving = [...document.querySelectorAll('[id^="solution-panel-"]')].some((p) => p.getAnimations().some((a) => a.playState === 'running'));
          const smooth = document.documentElement.classList.contains('lenis-smooth');
          still = !moving && !smooth && Math.abs(window.scrollY - last) < 0.5 ? still + 1 : 0;
          last = window.scrollY;
          if (still >= 8) resolve(true);
          else requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }),
    null,
    { timeout: 20_000 },
  );
}

test('Solutions accordion at 1536x776: Access control stays where it was clicked while CCTV closes above', async ({ page, isMobile }) => {
  test.skip(isMobile, 'desktop layout only; phones keep their own behaviour');
  await page.setViewportSize({ width: 1536, height: 776 });
  await open(page, '/solutions');
  const top = () => page.evaluate(() => document.getElementById('solution-button-access-control').getBoundingClientRect().top);
  await page.mouse.move(768, 388);
  for (let i = 0; i < 30; i += 1) {
    const d = (await top()) - 776 / 3;
    if (Math.abs(d) <= 6) break;
    await page.mouse.wheel(0, Math.max(-900, Math.min(900, d)));
    await settle(page);
  }
  const start = await top();
  expect(Math.abs(start - 776 / 3)).toBeLessThanOrEqual(12);
  await expect(page.locator('#solution-button-cctv')).toHaveAttribute('aria-expanded', 'true');
  const plus = await page.evaluate(() => {
    const r = document.querySelector('#solution-button-access-control > span[aria-hidden="true"]:last-child').getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  });
  await page.mouse.click(plus.x, plus.y);
  await expect(page.locator('#solution-button-access-control')).toHaveAttribute('aria-expanded', 'true');
  await settle(page);
  const end = await top();
  const header = await page.evaluate(() => document.querySelector('header').getBoundingClientRect().height);
  expect(Math.abs(end - start), `start ${start.toFixed(1)}, settled ${end.toFixed(1)}`).toBeLessThanOrEqual(8);
  expect(end).toBeGreaterThanOrEqual(header + 12);
  await expect(page.locator('#solution-button-cctv')).toHaveAttribute('aria-expanded', 'false');
});

test('Home appears once in the active menu and is marked current on the home page', async ({ page, isMobile }) => {
  await open(page, '/');
  if (isMobile) {
    await page.locator('button[aria-controls="mobile-menu"]').click();
    const menu = page.locator('#mobile-menu');
    await expect(menu.getByRole('link', { name: 'Home', exact: true })).toHaveCount(1);
    await expect(menu.locator('a[aria-current="page"]')).toHaveAttribute('href', '/');
  } else {
    const nav = page.locator('header nav[aria-label="Primary"]');
    await expect(nav.getByRole('link', { name: 'Home', exact: true })).toHaveCount(1);
    await expect(nav.locator('a').first()).toHaveAttribute('href', '/');
    await expect(nav.locator('a[aria-current="page"]')).toHaveCount(1);
    await expect(nav.locator('a[aria-current="page"]')).toHaveAttribute('href', '/');
  }
});

test('founder names: exactly Heena Khan and Rahul Jadhav, no earlier spelling', async ({ page }) => {
  await open(page, '/leadership');
  const names = await page.locator('main article h2').evaluateAll((hs) => hs.map((h) => h.textContent.replace(/\s+/g, ' ').trim()));
  expect(names).toEqual(['Heena Khan', 'Rahul Jadhav']);
  const text = await page.evaluate(() => `${document.title}\n${document.body.innerText}\n${[...document.querySelectorAll('[alt]')].map((i) => i.alt).join('\n')}`);
  expect(text).not.toMatch(/\b(?:hina|asif|suresh)\b/i);
});

test('fonts: Manrope headings and Inter text are loaded and applied', async ({ page }) => {
  await open(page, '/');
  const f = await page.evaluate(() => {
    const first = (el) => getComputedStyle(el).fontFamily.split(',')[0].replace(/["']/g, '').trim();
    return {
      check: document.fonts.check('680 32px "Manrope Variable"') && document.fonts.check('400 16px "Inter Variable"'),
      h1: first(document.querySelector('main h1 [data-binary-reveal]')),
      text: first(document.querySelector('main section[aria-labelledby="hero-title"] p')),
    };
  });
  expect(f).toEqual({ check: true, h1: 'Manrope Variable', text: 'Inter Variable' });
});
