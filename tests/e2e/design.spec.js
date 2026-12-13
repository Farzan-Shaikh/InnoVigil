// Phase-2 design regressions: no numbered labels, no Phase-1 red, no mono or
// terminal-style type, sentence-case section headings, BinaryReveal on h1s only.
import { test, expect } from '@playwright/test';
import { ROUTES, open, attachJson } from './helpers.js';

/** Numbered eyebrows, index numerals, figure captions and similar labels in visible text. */
function findNumberedLabels(scopeSelector) {
  const hits = [];
  const roots = [...document.querySelectorAll(scopeSelector)];
  const visible = (el) => {
    if (el.closest('.sr-only, [hidden]')) return false;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };
  const patterns = [
    ['bracketed index', /\[\s*[0-9A-Z]{1,3}\s*\]/],
    ['figure caption', /\bFig\.\s*\d+/i],
    ['numbered phase/sector/step', /\b(Phase|Sector|Step|Stage)\s+0?\d{1,2}\b/i],
    ['index fraction', /\b\d{2}\s*\/\s*\d{2}\b/],
    ['founder index', /^F\d$/],
    ['lone index numeral', /^0\d$|^\d{2}$/],
    ['percent counter', /^\d{3}%$/],
  ];
  for (const root of roots) {
    for (const el of root.querySelectorAll('*')) {
      const own = [...el.childNodes]
        .filter((n) => n.nodeType === Node.TEXT_NODE)
        .map((n) => n.textContent)
        .join('')
        .replace(/\s+/g, ' ')
        .trim();
      if (!own || !visible(el)) continue;
      for (const [kind, re] of patterns) {
        if (!re.test(own)) continue;
        // Lone numerals only count as index labels in small type.
        if (kind === 'lone index numeral' && parseFloat(getComputedStyle(el).fontSize) >= 24) continue;
        hits.push({ kind, text: own.slice(0, 60), tag: el.tagName.toLowerCase() });
      }
    }
  }
  return hits;
}

/** Any computed colour, background, border, outline, fill or stroke in a Phase-1 red. Form error text is excepted. */
function findPhase1Reds() {
  const REDS = [
    [0xe5, 0x09, 0x20],
    [0xd1, 0x06, 0x1c],
    [0xb8, 0x06, 0x1a],
    [0xff, 0x4d, 0x57],
  ];
  const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const cache = new Map();
  const parse = (c) => {
    if (cache.has(c)) return cache.get(c);
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillStyle = '#000';
    ctx.fillStyle = c;
    ctx.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
    const v = { r, g, b, a };
    cache.set(c, v);
    return v;
  };
  const isRed = (value) => {
    if (!value || value === 'none' || value === 'transparent' || value.startsWith('url(')) return false;
    const v = parse(value);
    if (v.a === 0) return false;
    return REDS.some(([r, g, b]) => Math.abs(v.r - r) <= 3 && Math.abs(v.g - g) <= 3 && Math.abs(v.b - b) <= 3);
  };
  const props = ['color', 'backgroundColor', 'borderTopColor', 'borderRightColor', 'borderBottomColor', 'borderLeftColor', 'outlineColor', 'textDecorationColor', 'fill', 'stroke'];
  const hits = [];
  for (const el of document.querySelectorAll('body, body *')) {
    if (el.closest('.text-danger, [id$="-error"], script, style, noscript')) continue;
    // Not rendered at all (inside display: none, e.g. the logo variant for another breakpoint).
    if (typeof el.checkVisibility === 'function' && !el.checkVisibility()) continue;
    const cs = getComputedStyle(el);
    if (cs.display === 'none') continue;
    for (const p of props) if (isRed(cs[p])) hits.push({ el: el.tagName.toLowerCase() + (el.id ? `#${el.id}` : ''), cls: String(el.className?.baseVal ?? el.className ?? '').slice(0, 60), prop: p, value: cs[p] });
    for (const attr of ['fill', 'stroke', 'stop-color']) {
      const v = el.getAttribute?.(attr);
      if (v && isRed(v)) hits.push({ el: el.tagName.toLowerCase(), cls: '', prop: `@${attr}`, value: v });
    }
  }
  return hits;
}

/** Type that must not appear: mono fonts, uppercase section headings, binary decoding below h1. */
function findTypeIssues() {
  const issues = [];
  for (const el of document.querySelectorAll('header *, main *, footer *')) {
    if (el.closest('.sr-only, [hidden]')) continue;
    const hasText = [...el.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && n.textContent.trim());
    if (!hasText) continue;
    const cs = getComputedStyle(el);
    if (cs.display === 'none') continue;
    if (/mono|plex|courier|consolas|menlo/i.test(cs.fontFamily)) issues.push({ kind: 'mono font', text: el.textContent.trim().slice(0, 40), font: cs.fontFamily.slice(0, 60) });
  }
  for (const h of document.querySelectorAll('main h2, main h3, main h4')) {
    if (h.closest('[aria-labelledby="cta-title"]')) continue; // the closing call to action stays in display type
    if (h.querySelector('[data-binary-reveal]')) issues.push({ kind: 'binary decoding on a section heading', text: h.textContent.trim().slice(0, 40) });
    const styled = h.matches('.type-display') ? h : h.querySelector('.type-display');
    if (styled || getComputedStyle(h).textTransform === 'uppercase') issues.push({ kind: 'uppercase section heading', text: h.textContent.trim().slice(0, 40) });
  }
  return issues;
}

for (const vp of [
  { name: 'desktop 1440x900', use: { viewport: { width: 1440, height: 900 } } },
  { name: 'phone 390x844', use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } },
]) {
  test.describe(vp.name, () => {
    // Reduced motion: final text everywhere (no binary digits mid-decode, no hidden reveals).
    test.use({ ...vp.use, reducedMotion: 'reduce' });

    for (const route of ROUTES) {
      test(`no numbered labels, Phase-1 red or mono type on ${route.path}`, async ({ page }, testInfo) => {
        await open(page, route.path);
        const labels = await page.evaluate(findNumberedLabels, 'header, main, footer');
        const reds = await page.evaluate(findPhase1Reds);
        const type = await page.evaluate(findTypeIssues);
        await attachJson(testInfo, 'design.json', { labels, reds, type });
        expect.soft(labels, 'numbered eyebrows, index numerals and figure captions').toEqual([]);
        expect.soft(reds.slice(0, 20), 'elements drawn in a Phase-1 red').toEqual([]);
        expect.soft(type, 'mono type, uppercase or decoding section headings').toEqual([]);
      });
    }
  });
}

test.describe('mobile menu (390x844)', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
  test('menu links have no numbers, the current page is marked, the close button sits inside the dialog', async ({ page }) => {
    await open(page, '/solutions');
    await page.locator('button[aria-controls="mobile-menu"]').click();
    const dialog = page.locator('#mobile-menu');
    await expect(dialog).toBeVisible();
    expect(await page.evaluate(findNumberedLabels, '#mobile-menu')).toEqual([]);
    expect(await page.evaluate(findPhase1Reds)).toEqual([]);
    await expect(dialog.locator('a[aria-current="page"]')).toHaveAttribute('href', '/solutions');
    const close = dialog.getByRole('button', { name: /close menu/i });
    await expect(close).toBeVisible();
    const box = await close.boundingBox();
    expect(box.height).toBeGreaterThanOrEqual(44);
    const toggle = await page.locator('button[aria-controls="mobile-menu"]').boundingBox();
    expect(toggle.width).toBeGreaterThanOrEqual(44);
    expect(toggle.height).toBeGreaterThanOrEqual(44);
  });
});

test('header navigation: no numbers, no decoding, gold underline marks the current page', async ({ page }) => {
  await open(page, '/industries');
  const nav = page.locator('header nav[aria-label="Primary"]');
  await expect(nav.locator('[data-binary-reveal]')).toHaveCount(0);
  const texts = await nav.locator('a').allInnerTexts();
  for (const t of texts) expect(t.trim()).toMatch(/^[A-Za-z ]+$/);
  const current = nav.locator('a[aria-current="page"]');
  await expect(current).toHaveAttribute('href', '/industries');
  const lineOf = (a) => {
    const cs = getComputedStyle(a.querySelector('span[aria-hidden="true"]'));
    // Tailwind 4 scales through the `scale` property; the x factor comes first.
    return { color: cs.backgroundColor, scaleX: Number.parseFloat(cs.scale === 'none' ? '1' : cs.scale.split(' ')[0]) };
  };
  const active = await current.evaluate(lineOf);
  const idle = await nav.locator('a[href="/about"]').evaluate(lineOf);
  expect(active.color, 'gold-500 underline on dark').toBe('rgb(212, 164, 55)');
  expect(active.scaleX).toBe(1);
  expect(idle.scaleX).toBe(0);
});

test('no Phase-1 red with full motion (custom cursor, hover states)', async ({ page }) => {
  await open(page, '/');
  await page.mouse.move(400, 300);
  await page.mouse.move(700, 420, { steps: 4 });
  await page.locator('header nav a[href="/about"]').hover();
  await page.waitForTimeout(400);
  expect(await page.evaluate(findPhase1Reds)).toEqual([]);
});

test('primary button: gold fill with navy text, at least 44 px tall', async ({ page }) => {
  await open(page, '/');
  const cta = page.locator('main section[aria-labelledby="hero-title"] [data-cta="primary"]');
  const facts = await cta.evaluate((el) => {
    const cs = getComputedStyle(el);
    return { bg: cs.backgroundColor, color: cs.color, h: el.getBoundingClientRect().height };
  });
  expect(facts.bg).toBe('rgb(212, 164, 55)');
  expect(facts.color).toBe('rgb(6, 21, 46)');
  expect(facts.h).toBeGreaterThanOrEqual(44);
});
