// Phase-2 design regressions: no numbered labels, no Phase-1 red, no mono or
// terminal-style type, sentence-case section headings, BinaryReveal on h1s only.
import { test, expect } from '@playwright/test';
import { ROUTES, open, attachJson } from './helpers.js';
import { menuNav } from '../../src/content/navigation.js';
import { solutions } from '../../src/content/solutions.js';

// Outline icons the final round added (src/components/ui/Icon.jsx): one per navigation
// item (header and mobile menu) and one per solution row. None of them is an arrow.
const ALLOWED_ICONS = [...new Set([...menuNav.map((n) => n.icon), ...solutions.map((s) => s.icon)])];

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

/*
 * Decorative arrows are gone (client brief, December 2026): no arrow icons, no
 * arrow glyphs in text, no arrow content in ::before/::after. The icons that
 * stay are the logo and crest artwork, the navigation and solution outline
 * icons (final round, `allowed`), the Sector select indicator and the CSS-drawn
 * plus/minus, menu and close marks.
 */
function findArrows(allowed) {
  const ARROW_CHARS = /[\u2190-\u21ff\u2794-\u27bf\u27f0-\u27ff\u2900-\u297f\u2b00-\u2b2f\u00bb\u203a\u2039\u00ab]/;
  const roots = [...document.querySelectorAll('header, main, footer, #mobile-menu')];
  const svgs = [];
  const unexpected = [];
  for (const root of roots) {
    for (const svg of root.querySelectorAll('svg')) {
      const kind = svg.querySelector('defs')
        ? 'brand'
        : allowed.includes(svg.dataset.icon)
          ? 'icon'
          : svg.previousElementSibling?.tagName === 'SELECT'
            ? 'select-indicator'
            : 'unexpected';
      svgs.push(kind);
      if (kind === 'unexpected') unexpected.push({ where: root.tagName.toLowerCase(), viewBox: svg.getAttribute('viewBox'), html: svg.outerHTML.slice(0, 120) });
    }
  }
  const glyphs = [];
  const pseudo = [];
  for (const root of roots) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      if (n.parentElement?.closest('script, style')) continue;
      if (ARROW_CHARS.test(n.textContent)) glyphs.push(n.textContent.trim().slice(0, 60));
    }
    for (const el of root.querySelectorAll('*')) {
      for (const p of ['::before', '::after']) {
        const c = getComputedStyle(el, p).content;
        if (c && c !== 'none' && c !== 'normal' && (ARROW_CHARS.test(c) || /url\(/.test(c))) pseudo.push({ el: el.tagName.toLowerCase(), p, c: c.slice(0, 40) });
      }
    }
  }
  return { svgs, unexpected, glyphs, pseudo };
}

test.describe('no decorative arrows', () => {
  for (const vp of [
    { name: 'desktop 1440x900', use: { viewport: { width: 1440, height: 900 } } },
    { name: 'phone 390x844', use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } },
  ]) {
    test.describe(vp.name, () => {
      test.use({ ...vp.use, reducedMotion: 'reduce' });
      for (const route of ROUTES) {
        test(`${route.path}: only the logo, outline icons and select icon; no arrow glyphs or pseudo-element arrows`, async ({ page }, testInfo) => {
          await open(page, route.path);
          if (vp.use.isMobile) {
            await page.locator('button[aria-controls="mobile-menu"]').click();
            await expect(page.locator('#mobile-menu')).toBeVisible();
          }
          const r = await page.evaluate(findArrows, ALLOWED_ICONS);
          await attachJson(testInfo, 'arrows.json', r);
          expect(r.unexpected, 'unexpected SVG icons').toEqual([]);
          expect(r.glyphs, 'arrow characters in text').toEqual([]);
          expect(r.pseudo, 'arrow content in pseudo-elements').toEqual([]);
          expect(r.svgs, 'the logo is still drawn').toContain('brand');
        });
      }
    });
  }
});

test('kept controls: plus/minus on every solution, the select indicator, menu and close marks', async ({ browser }) => {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await open(page, '/solutions');
  const rows = await page.locator('[data-accordion-button]').evaluateAll((buttons) =>
    buttons.map((b) => {
      const icon = b.querySelector(':scope > span[aria-hidden="true"]:last-child');
      const bars = icon ? [...icon.children] : [];
      const vertical = bars[1] ? getComputedStyle(bars[1]) : null;
      const scaleY = vertical ? (vertical.scale === 'none' ? 1 : Number.parseFloat(vertical.scale.split(' ')[1] ?? vertical.scale)) : null;
      return { expanded: b.getAttribute('aria-expanded'), bars: bars.length, size: icon ? Math.round(icon.getBoundingClientRect().width) : 0, scaleY };
    }),
  );
  expect(rows).toHaveLength(10);
  for (const r of rows) {
    expect(r.bars, 'plus/minus drawn from two bars').toBe(2);
    expect(r.size).toBeGreaterThanOrEqual(12);
    // Open: the vertical bar is folded away (minus). Closed: plus.
    expect(r.scaleY, `aria-expanded=${r.expanded}`).toBeCloseTo(r.expanded === 'true' ? 0 : 1, 1);
  }
  await page.close();

  const contact = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await open(contact, '/contact');
  const indicator = contact.locator('select[name="sector"] + svg');
  await expect(indicator).toHaveCount(1);
  await expect(indicator).toHaveAttribute('aria-hidden', 'true');
  await contact.close();

  const phone = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await open(phone, '/');
  const toggle = phone.locator('button[aria-controls="mobile-menu"]');
  await expect(toggle.locator('span[aria-hidden="true"] > span')).toHaveCount(2); // the two menu bars
  await toggle.click();
  await expect(phone.locator('#mobile-menu').getByRole('button', { name: /close menu/i }).locator('span[aria-hidden="true"] > span')).toHaveCount(2); // the X
  await phone.close();
});

test('buttons: centred labels, balanced padding, at least 44 px tall; text links have no icons', async ({ page }) => {
  const checks = [
    ['/', 'main section[aria-labelledby="hero-title"] [data-cta="primary"]'],
    ['/', 'main section[aria-labelledby="cta-title"] a'],
    ['/this-page-does-not-exist', 'main a[href="/"]'],
    ['/contact', 'main form button[type="submit"]'],
  ];
  for (const [path, selector] of checks) {
    await open(page, path);
    const b = page.locator(selector).first();
    await b.scrollIntoViewIfNeeded();
    const f = await b.evaluate((el) => {
      const cs = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      const range = document.createRange();
      range.selectNodeContents(el);
      const t = range.getBoundingClientRect();
      return {
        h: r.height,
        justify: cs.justifyContent,
        padL: Number.parseFloat(cs.paddingLeft),
        padR: Number.parseFloat(cs.paddingRight),
        offset: Math.abs(t.left + t.width / 2 - (r.left + r.width / 2)),
        icons: el.querySelectorAll('svg').length,
      };
    });
    expect(f.h, `${path} ${selector} height`).toBeGreaterThanOrEqual(44);
    expect(f.justify, `${path} ${selector} centred`).toBe('center');
    expect(f.padL, `${path} ${selector} balanced padding`).toBe(f.padR);
    expect(f.offset, `${path} ${selector} label centred`).toBeLessThanOrEqual(1);
    expect(f.icons, `${path} ${selector} no icon`).toBe(0);
  }
  await open(page, '/');
  const links = await page.locator('main a:has([data-underline])').evaluateAll((els) => els.map((a) => ({ text: a.innerText.trim(), icons: a.querySelectorAll('svg').length, h: a.getBoundingClientRect().height })));
  // Final round: four remain after the Home restructure (statement, solutions, lifecycle and industries).
  expect(links.length, 'secondary text links on Home').toBeGreaterThanOrEqual(4);
  for (const l of links) {
    expect(l.icons, `${l.text}: no icon`).toBe(0);
    expect(l.h, `${l.text}: target height`).toBeGreaterThanOrEqual(44);
  }
});

/*
 * Typefaces (src/styles/index.css): Manrope for headlines and headings, Inter
 * for text, navigation and controls; one self-hosted Latin file each. A fresh
 * context is a cold cache, so every request is visible here.
 */
for (const vp of [
  { name: 'desktop 1536x776', use: { viewport: { width: 1536, height: 776 } } },
  { name: 'phone 390x844', use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } },
]) {
  test.describe(`fonts, ${vp.name}`, () => {
    test.use(vp.use);
    test('cold load: only the Manrope and Inter Latin files, the right computed faces, the hero wraps as designed', async ({ page }, testInfo) => {
      const fontRequests = [];
      page.on('request', (r) => {
        if (r.resourceType() === 'font' || /\.(woff2?|ttf|otf)(\?|$)/.test(r.url())) fontRequests.push(new URL(r.url()).pathname);
      });
      await open(page, '/');
      const facts = await page.evaluate(() => {
        const first = (el) => getComputedStyle(el).fontFamily.split(',')[0].replace(/["']/g, '').trim();
        const loaded = [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family.replace(/["']/g, ''));
        const h1 = document.querySelector('main h1 [data-binary-reveal]');
        const lines = [...h1.querySelectorAll(':scope > span[aria-hidden] > span')].map((line) => {
          const tops = new Set([...line.querySelectorAll('[data-w]')].map((w) => Math.round(w.getBoundingClientRect().top)));
          return tops.size;
        });
        return {
          loaded: [...new Set(loaded)].sort(),
          check: document.fonts.check('680 32px "Manrope Variable"') && document.fonts.check('400 16px "Inter Variable"'),
          h1: first(h1),
          h1Weight: getComputedStyle(h1).fontWeight,
          h2: first(document.querySelector('main h2')),
          lede: first(document.querySelector('main section[aria-labelledby="hero-title"] p')),
          nav: first(document.querySelector('header nav a') || document.querySelector('header button')),
          button: first(document.querySelector('[data-cta="primary"]')),
          footer: first(document.querySelector('footer p')),
          h1Lines: lines,
          uppercase: getComputedStyle(h1).textTransform,
        };
      });
      await attachJson(testInfo, 'fonts.json', { fontRequests, facts });
      expect(facts.check, 'both faces available').toBe(true);
      // The metric-matched "… Fallback" faces are local Arial and also report as loaded.
      expect(facts.loaded.filter((f) => !/ Fallback$/.test(f))).toEqual(['Inter Variable', 'Manrope Variable']);
      expect(facts.h1).toBe('Manrope Variable');
      expect(Number(facts.h1Weight)).toBeGreaterThanOrEqual(650);
      expect(Number(facts.h1Weight)).toBeLessThanOrEqual(720);
      expect(facts.h2).toBe('Manrope Variable');
      for (const k of ['lede', 'nav', 'button', 'footer']) expect(facts[k], k).toBe('Inter Variable');
      expect(facts.uppercase, 'headline in its own case (brand spelling kept)').toBe('none');
      // "Integrated / security and / surveillance.": three designed lines, none of them wrapped.
      expect(facts.h1Lines).toEqual([1, 1, 1]);
      // One Latin file per family; no Archivo, IBM Plex Mono or other subsets.
      const unique = [...new Set(fontRequests)];
      expect(unique.length, unique.join(', ')).toBe(2);
      expect(unique.some((u) => /manrope-latin-wght-normal/.test(u))).toBe(true);
      expect(unique.some((u) => /inter-latin-wght-normal/.test(u))).toBe(true);
      expect(unique.filter((u) => /archivo|plex/i.test(u))).toEqual([]);
    });
  });
}
