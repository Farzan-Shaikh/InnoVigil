// Cross-engine smoke subset (playwright.cross.config.js): WebKit (iPhone profile
// and desktop) and Firefox. Engine emulation, not physical devices.
import { test, expect } from '@playwright/test';
import { ROUTES, open, h1Text, trackErrors } from '../e2e/helpers.js';

const overflow = () => ({ scrollWidth: document.documentElement.scrollWidth, clientWidth: document.documentElement.clientWidth });

for (const route of ROUTES) {
  test(`${route.path}: loads with its h1, no errors, no horizontal overflow`, async ({ page, isMobile }) => {
    const errors = trackErrors(page);
    await open(page, route.path);
    expect(await h1Text(page)).toBe(route.h1);
    // Phones are checked at their own width; desktop engines at 1440 and 390.
    const widths = isMobile ? [null] : [1440, 390];
    for (const width of widths) {
      if (width) await page.setViewportSize({ width, height: width < 768 ? 844 : 900 });
      await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
      const m = await page.evaluate(overflow);
      expect(m.scrollWidth, `no horizontal overflow at ${width ?? 'device'} px`).toBeLessThanOrEqual(m.clientWidth + 1);
    }
    await page.waitForTimeout(600);
    expect(errors, errors.join('\n')).toEqual([]);
  });
}

test('contact dropdown: light colour scheme, readable options, selectable', async ({ page, browserName, isMobile }) => {
  await open(page, '/contact');
  const select = page.locator('main form select[name="sector"]');
  const facts = await select.evaluate((el) => {
    const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    const parse = (c) => {
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = '#000';
      ctx.fillStyle = c;
      ctx.fillRect(0, 0, 1, 1);
      const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
      return { r, g, b, a: a / 255 };
    };
    const lum = ({ r, g, b }) => {
      const ch = (v) => {
        const s = v / 255;
        return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
      };
      return 0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(b);
    };
    const ratio = (a, b) => {
      const [l1, l2] = [lum(a), lum(b)].sort((x, y) => y - x);
      return (l1 + 0.05) / (l2 + 0.05);
    };
    const worst = Math.min(
      ...[...el.options].map((o) => {
        const cs = getComputedStyle(o);
        const bg = parse(cs.backgroundColor);
        return ratio(parse(cs.color), bg.a > 0 ? bg : parse('#ffffff'));
      }),
    );
    return { scheme: getComputedStyle(el).colorScheme, worst: +worst.toFixed(2), closed: +ratio(parse(getComputedStyle(el).color), parse(getComputedStyle(el).backgroundColor)).toFixed(2) };
  });
  expect(facts.scheme).toBe('light');
  expect(facts.closed).toBeGreaterThanOrEqual(4.5);
  expect(facts.worst).toBeGreaterThanOrEqual(4.5);

  // Keyboard selection where the engine changes a closed select with the arrow keys;
  // touch profiles open a native picker instead, so the value is set directly there.
  if (!isMobile && browserName !== 'webkit') {
    await select.focus();
    await page.keyboard.press('ArrowDown');
    await expect.poll(() => select.inputValue()).not.toBe('');
  } else {
    await select.selectOption('healthcare');
    await expect(select).toHaveValue('healthcare');
  }
});
