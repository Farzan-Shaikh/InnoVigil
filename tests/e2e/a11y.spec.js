// Lightweight accessibility checks (no axe): alt text, landmarks, heading order,
// accessible names for controls, and a colour-contrast spot check for mono labels.
import { test, expect } from '@playwright/test';
import { ROUTES, open, attachJson } from './helpers.js';

for (const route of ROUTES) {
  test.describe(`a11y ${route.path}`, () => {
    test('images have alt, landmarks exist, headings do not skip levels, controls are named', async ({ page }, testInfo) => {
      await open(page, route.path);

      const missingAlt = await page.locator('img:not([alt])').evaluateAll((imgs) => imgs.map((i) => i.currentSrc || i.src));
      expect(missingAlt, 'img elements without an alt attribute').toEqual([]);

      await expect(page.getByRole('banner')).toHaveCount(1);
      await expect(page.getByRole('navigation', { name: 'Primary' })).toHaveCount(1);
      await expect(page.getByRole('main')).toHaveCount(1);
      await expect(page.getByRole('contentinfo')).toHaveCount(1);

      const headings = await page.evaluate(() =>
        [...document.querySelectorAll('h1, h2, h3, h4, h5, h6')]
          .filter((h) => !h.closest('[hidden], [aria-hidden="true"]'))
          .map((h) => ({ level: Number(h.tagName[1]), text: (h.querySelector('.sr-only')?.textContent || h.textContent).replace(/\s+/g, ' ').trim().slice(0, 50) })),
      );
      await attachJson(testInfo, 'headings.json', headings);
      expect(headings[0]?.level, 'first heading is the h1').toBe(1);
      const skips = [];
      for (let i = 1; i < headings.length; i += 1) {
        if (headings[i].level > headings[i - 1].level + 1) skips.push(`${headings[i - 1].text} (h${headings[i - 1].level}) → ${headings[i].text} (h${headings[i].level})`);
      }
      expect(skips, 'heading levels skipped').toEqual([]);

      const unnamed = await page.evaluate(() => {
        const nameOf = (el) => {
          const aria = el.getAttribute('aria-label');
          if (aria && aria.trim()) return aria.trim();
          const by = el.getAttribute('aria-labelledby');
          if (by) {
            const t = by.split(/\s+/).map((id) => document.getElementById(id)?.textContent || '').join(' ').trim();
            if (t) return t;
          }
          if (el.labels && el.labels.length) return [...el.labels].map((l) => l.textContent).join(' ').trim();
          if (el.matches('button, a')) {
            const t = (el.innerText || el.textContent || '').trim();
            if (t) return t;
            const img = el.querySelector('img[alt], svg[aria-label], svg title');
            if (img) return img.getAttribute?.('alt') || img.getAttribute?.('aria-label') || img.textContent;
          }
          return el.getAttribute('title') || '';
        };
        return [...document.querySelectorAll('a[href], button, input, select, textarea')]
          .filter((el) => !el.closest('[aria-hidden="true"], [hidden]') && el.type !== 'hidden')
          .filter((el) => !nameOf(el))
          .map((el) => el.outerHTML.slice(0, 120));
      });
      expect(unnamed, 'interactive elements without an accessible name').toEqual([]);
    });
  });
}

/*
 * Contrast spot check for the mono `.type-label` text (11px uppercase, so the
 * 4.5:1 small-text threshold applies). Effective colours are composited:
 * text alpha over the section background, section background over the page
 * charcoal (#232421). Light sections are 90% paper over the stage; charcoal is
 * used as the backdrop, the darkest common case under the frosted surface.
 */
function collectLabelContrast() {
  // Any CSS colour (rgb, oklab from Tailwind's colour-mix, color(srgb …)) → sRGB bytes via a canvas pixel.
  const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const cache = new Map();
  const parse = (c) => {
    if (cache.has(c)) return cache.get(c);
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillStyle = '#000';
    ctx.fillStyle = c;
    ctx.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
    const v = { r, g, b, a: a / 255 };
    cache.set(c, v);
    return v;
  };
  const over = (top, bottom) => ({
    r: top.r * top.a + bottom.r * (1 - top.a),
    g: top.g * top.a + bottom.g * (1 - top.a),
    b: top.b * top.a + bottom.b * (1 - top.a),
    a: 1,
  });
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
  const hex = ({ r, g, b }) => `#${[r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
  const PAGE = { r: 0x23, g: 0x24, b: 0x21, a: 1 };

  const background = (el) => {
    const layers = [];
    for (let n = el; n && n !== document.documentElement; n = n.parentElement) {
      const value = getComputedStyle(n).backgroundColor;
      if (value === 'rgba(0, 0, 0, 0)' || value === 'transparent') continue;
      const bg = parse(value);
      if (bg.a > 0) {
        layers.push(bg);
        if (bg.a >= 1) break;
      }
    }
    return layers.reverse().reduce((acc, layer) => over(layer, acc), PAGE);
  };
  const themeOf = (el) => {
    if (el.closest('footer')) return 'footer (ink-950)';
    const section = el.closest('[data-theme]');
    if (!section) return 'dark';
    if (section.classList.contains('surface-ink') || el.closest('.surface-ink')) return 'ink';
    return section.dataset.theme;
  };

  const rows = [];
  for (const el of document.querySelectorAll('main .type-label, footer .type-label')) {
    if (el.closest('.sr-only, [hidden], [aria-hidden="true"]')) continue;
    const text = (el.innerText || '').replace(/\s+/g, ' ').trim();
    if (!text) continue;
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    const bg = background(el);
    const fg = over(parse(getComputedStyle(el).color), bg);
    rows.push({ theme: themeOf(el), text: text.slice(0, 40), fg: hex(fg), bg: hex(bg), ratio: +ratio(fg, bg).toFixed(2) });
  }
  return rows;
}

test('contrast spot check: mono labels meet 4.5:1 on dark, light and ink surfaces', async ({ page }, testInfo) => {
  const all = [];
  for (const path of ['/', '/about', '/leadership', '/contact', '/solutions']) {
    await open(page, path);
    for (const row of await page.evaluate(collectLabelContrast)) all.push({ route: path, ...row });
  }
  // Unique colour pairs per theme, worst first.
  const pairs = new Map();
  for (const r of all) {
    const key = `${r.theme}|${r.fg}|${r.bg}`;
    const p = pairs.get(key) || { theme: r.theme, fg: r.fg, bg: r.bg, ratio: r.ratio, count: 0, samples: [] };
    p.count += 1;
    if (p.samples.length < 3) p.samples.push(`${r.route}: ${r.text}`);
    pairs.set(key, p);
  }
  const summary = [...pairs.values()].sort((a, b) => a.ratio - b.ratio);
  await attachJson(testInfo, 'label-contrast.json', summary);
  testInfo.annotations.push({ type: 'contrast', description: JSON.stringify(summary.filter((p) => p.ratio < 4.5)) });
  for (const theme of ['dark', 'light', 'ink']) {
    expect(all.filter((r) => r.theme === theme).length, `at least 3 sampled labels on ${theme}`).toBeGreaterThanOrEqual(3);
  }
  const failing = summary.filter((p) => p.ratio < 4.5);
  expect(failing, JSON.stringify(failing, null, 1)).toEqual([]);
});
