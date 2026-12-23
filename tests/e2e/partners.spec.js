// "Our Technology Partners" (Lens): content, the scroll-driven shot in both
// directions, reduced motion and layout at each breakpoint.
import { test, expect } from '@playwright/test';
import { open } from './helpers.js';

const NAMES = ['Creative Newtech Limited', 'Zicom', 'Infinova', 'Matrix', 'Sparsh', 'AT&T', 'Honeywell', 'Ravel', 'Securitron', 'Dahua'];
const SECTION = '[data-section="technology-partners"]';

const lens = (page) => page.locator(SECTION);
/** Scrolls to a share of the pinned travel (0 = start, 1 = end) and waits for that frame. */
const scrub = async (page, share) => {
  await lens(page).evaluate((el, k) => {
    const travel = el.offsetHeight - el.firstElementChild.offsetHeight;
    window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY + travel * k, behavior: 'instant' });
  }, share);
  await expect.poll(async () => Math.abs(Number(await lens(page).getAttribute('data-progress')) - share)).toBeLessThan(0.004);
};
const show = (page) => scrub(page, 1);
const frame = (page) =>
  lens(page).evaluate((el) => ({
    zoom: Number(el.querySelector('.lens-canvas').dataset.zoom),
    glass: Number(el.querySelector('.lens-glass').style.opacity),
    tiles: [...el.querySelectorAll('.lens-tile')].map((li) => `${li.style.opacity} ${li.style.transform}`),
    shown: [...el.querySelectorAll('.lens-tile')].filter((li) => Number(li.style.opacity) === 1).length,
  }));

test('sits directly above the closing call to action with ten named, loaded logos', async ({ page }) => {
  await open(page, '/');
  const section = page.locator(SECTION);
  await expect(section.getByRole('heading', { level: 2 })).toHaveAccessibleName('Our Technology Partners');
  expect(await section.evaluate((el) => el.nextElementSibling?.getAttribute('aria-labelledby'))).toBe('cta-title');
  const items = section.locator('li');
  await expect(items).toHaveCount(10);
  await show(page);
  for (const [i, name] of NAMES.entries()) {
    const img = items.nth(i).locator('img');
    await expect(img).toHaveAttribute('alt', `${name} logo`);
    await expect(img).toHaveAttribute('src', /^\/images\/partners\//);
    await expect.poll(() => img.evaluate((el) => el.complete && el.naturalWidth > 0), name).toBe(true);
    const drift = await img.evaluate((el) => Math.abs(el.offsetWidth / el.offsetHeight / (Number(el.getAttribute('width')) / Number(el.getAttribute('height'))) - 1));
    expect(drift, `${name} keeps its proportions`).toBeLessThan(0.05);
  }
});

test('scrolling down goes in through the lens and brings up all ten logos; scrolling up runs it backwards', async ({ page }) => {
  await open(page, '/');
  const steps = [0, 0.2, 0.35, 0.45, 0.6, 0.75, 1];
  const down = [];
  for (const k of steps) {
    await scrub(page, k);
    down.push(await frame(page));
  }
  expect(down[0]).toMatchObject({ zoom: 1, glass: 0, shown: 0 });
  expect(down[2].zoom).toBeGreaterThan(down[1].zoom);
  expect(down[3].zoom).toBeGreaterThan(down[2].zoom);
  expect(down[4].glass).toBe(1);
  expect(down[4].shown).toBeGreaterThan(0);
  expect(down[5].shown).toBeGreaterThan(down[4].shown);
  expect(down[6].shown).toBe(10);
  // The same scroll position shows the same picture on the way back.
  for (const [i, k] of [...steps.entries()].reverse()) {
    await scrub(page, k);
    const { zoom, ...up } = await frame(page);
    const { zoom: before, ...rest } = down[i];
    expect(up).toEqual(rest);
    if (k < 0.5) expect(zoom).toBe(before);
  }
});

test('stays pinned during the shot and stops when the scrolling stops', async ({ page }) => {
  await open(page, '/');
  await scrub(page, 0.3);
  const top = () => page.locator(`${SECTION} .lens-stage`).evaluate((el) => Math.round(el.getBoundingClientRect().top));
  expect(await top()).toBe(0);
  const before = await frame(page);
  await page.waitForTimeout(600);
  expect(await frame(page)).toEqual(before);
  await scrub(page, 0.8);
  expect(await top()).toBe(0);
});

test('draws the camera before the lens fills the screen', async ({ page }) => {
  await open(page, '/');
  await scrub(page, 0.02);
  const painted = () =>
    page.locator(`${SECTION} .lens-canvas`).evaluate((el) => {
      const { data } = el.getContext('2d').getImageData(el.width / 2 - 20, el.height / 2 - 20, 40, 40);
      return data.some((v, i) => i % 4 === 3 && v > 200);
    });
  await expect.poll(painted).toBe(true);
  await scrub(page, 0.4);
  await expect.poll(painted).toBe(true);
});

test.describe('reduced motion', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });
  test('nothing is pinned and every logo is in place', async ({ page }) => {
    await open(page, '/');
    const r = await lens(page).evaluate((el) => ({
      screens: el.offsetHeight / window.innerHeight,
      canvas: el.querySelectorAll('canvas').length,
      opacity: [...el.querySelectorAll('.lens-tile')].map((li) => getComputedStyle(li).opacity),
    }));
    expect(r.screens).toBeLessThan(1.2);
    expect(r.canvas).toBe(0);
    expect(r.opacity).toEqual(Array(10).fill('1'));
  });
});

for (const [width, height, columns] of [[320, 568, 2], [360, 740, 2], [390, 844, 2], [844, 390, 5], [768, 1024, 5], [1024, 768, 5], [1440, 900, 5], [1920, 1080, 5], [2560, 1300, 5]]) {
  test(`${width}x${height}: ${columns} columns, heading and all logos on one screen below the header`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await open(page, '/');
    await show(page);
    const r = await lens(page).evaluate((el) => {
      const grid = el.querySelector('.lens-grid');
      const g = grid.getBoundingClientRect();
      const h = el.querySelector('h2').getBoundingClientRect();
      const header = parseFloat(getComputedStyle(document.querySelector('header .shell')).height);
      return {
        columns: getComputedStyle(grid).gridTemplateColumns.split(' ').length,
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        spill: [...grid.children].some((li) => li.scrollWidth > li.clientWidth || li.scrollHeight > li.clientHeight),
        clearOfHeader: h.top >= header,
        clearOfHeading: g.top >= h.bottom,
        bottom: window.innerHeight - g.bottom,
      };
    });
    expect(r).toMatchObject({ columns, spill: false, clearOfHeader: true, clearOfHeading: true });
    expect(r.overflow).toBeLessThanOrEqual(0);
    expect(r.bottom).toBeGreaterThanOrEqual(0);
  });
}

test('logos sit on thin glass, not white cards, and none is dark on the navy', async ({ page }) => {
  await open(page, '/');
  await show(page);
  const tiles = lens(page).locator('.lens-tile');
  for (const [i, name] of NAMES.entries()) {
    const r = await tiles.nth(i).evaluate(async (li) => {
      const img = li.querySelector('img');
      await img.decode();
      const canvas = Object.assign(document.createElement('canvas'), { width: 240, height: 120 });
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, 240, 120);
      const { data } = ctx.getImageData(0, 0, 240, 120);
      const lin = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
      let solid = 0;
      let dark = 0;
      for (let k = 0; k < data.length; k += 4) {
        if (data[k + 3] < 200) continue;
        solid += 1;
        if (0.2126 * lin(data[k]) + 0.7152 * lin(data[k + 1]) + 0.0722 * lin(data[k + 2]) < 0.1) dark += 1;
      }
      return { alpha: Number(getComputedStyle(li).backgroundColor.match(/[\d.]+(?=\)$)/)[0]), dark: dark / solid };
    });
    expect(r.alpha, `${name} card is see-through`).toBeLessThan(0.2);
    // Zicom's shield keeps its black outline inside a white border.
    expect(r.dark, `${name} is readable on navy`).toBeLessThan(name === 'Zicom' ? 0.35 : 0.05);
  }
});
