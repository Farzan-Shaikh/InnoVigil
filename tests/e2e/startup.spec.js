// Startup sequence: early binary digits, bounded hand-over, once per session, reduced motion.
import { test, expect } from '@playwright/test';
import { STARTUP_OVERLAY, HANDOVER_LIMIT_MS, installIntroProbe, readIntroProbe as readProbe, attachJson, trackErrors } from './helpers.js';

/*
 * Phase 2 look, recorded at the overlay's first commit: deep navy backdrop,
 * no percentage counter or technical label, no mono type, a gold progress
 * line that screen readers skip, and no red in the overlay's own elements
 * (the flat emblem's SVG artwork belongs to the brand component).
 */
function installLookProbe() {
  const read = (overlay) => {
    const rgb = (v) => (v.match(/\d+(\.\d+)?/g) || []).map(Number);
    const reddish = (v) => {
      const [r, g, b, a = 1] = rgb(v);
      return a > 0.05 && r > 150 && g < 90 && b < 90;
    };
    const backdrop = overlay.querySelector('[data-startup-backdrop]');
    const progress = overlay.querySelector('[data-startup-progress]');
    const fill = progress?.firstElementChild;
    const html = [...overlay.querySelectorAll('*')].filter((el) => !el.closest('svg'));
    return {
      backdrop: backdrop ? getComputedStyle(backdrop).backgroundColor : null,
      backdropOpacity: backdrop ? getComputedStyle(backdrop).opacity : null,
      progressHidden: Boolean(progress?.closest('[aria-hidden="true"]')),
      progressFill: fill ? getComputedStyle(fill).backgroundColor : null,
      percent: /\d+\s*%/.test(overlay.textContent || ''),
      typeLabel: overlay.querySelectorAll('.type-label').length,
      mono: html.filter((el) => /mono/i.test(getComputedStyle(el).fontFamily)).length,
      red: html
        .filter((el) => {
          const s = getComputedStyle(el);
          return reddish(s.color) || reddish(s.backgroundColor) || reddish(s.borderTopColor);
        })
        .map((el) => el.className || el.tagName)
        .slice(0, 5),
    };
  };
  const mo = new MutationObserver(() => {
    const overlay = document.querySelector('div.fixed[role="status"]');
    if (!overlay || window.__look) return;
    window.__look = read(overlay);
    mo.disconnect();
  });
  mo.observe(document, { subtree: true, childList: true });
}

test.describe('startup sequence (default motion)', () => {
  test('plays on /?intro=1: early digits, accessible name, bounded hand-over, then not again in the session', async ({ page }, testInfo) => {
    const errors = trackErrors(page);
    await page.addInitScript(installIntroProbe);
    await page.addInitScript(installLookProbe);
    await page.goto('/?intro=1', { waitUntil: 'commit' });

    const overlay = page.locator(STARTUP_OVERLAY);
    await expect(overlay).toBeAttached({ timeout: 5_000 });
    await expect(overlay).toHaveAttribute('aria-label', /InnoVigil/);
    await expect(overlay).toHaveAttribute('aria-live', 'polite');
    await expect(page.locator('html')).toHaveAttribute('data-intro', 'playing');
    // The page underneath is hidden while it plays.
    expect(await page.locator('main#main').evaluate((el) => getComputedStyle(el).opacity)).toBe('0');

    await expect(page.locator('html')).not.toHaveAttribute('data-intro', /.*/, { timeout: HANDOVER_LIMIT_MS + 2_000 });
    await expect(overlay).toHaveCount(0, { timeout: 3_000 });
    const t = await readProbe(page);
    await attachJson(testInfo, 'startup-timing.json', t);
    testInfo.annotations.push({
      type: 'timing',
      description: `overlay ${Math.round(t.overlayAt)} ms, digits ${Math.round(t.digitsAt)} ms, hand-over ${Math.round(t.handoverAt)} ms, unmount ${Math.round(t.unmountAt)} ms`,
    });

    expect(t.digitsAt, 'binary digits observed').not.toBeNull();
    expect(t.digitsSample).toMatch(/^[01]+$/);
    // Digits are painted with the overlay's first commit (initial="binary"),
    // i.e. they are part of the first contentful paint: no blank decode phase.
    expect(t.digitsAt - t.overlayAt, 'digits within 400 ms of the overlay appearing').toBeLessThanOrEqual(400);
    expect(t.digitsAt, 'digits present by the first contentful paint').toBeLessThanOrEqual(t.fcp + 50);
    expect(t.handoverAt, `hand-over within ${HANDOVER_LIMIT_MS} ms of navigation start`).toBeLessThanOrEqual(HANDOVER_LIMIT_MS);
    expect(t.handoverAt, 'choreography minimum (~1.9 s) respected').toBeGreaterThanOrEqual(1900);

    // Phase 2 look from the very first commit of the overlay.
    const look = await page.evaluate(() => window.__look);
    await attachJson(testInfo, 'startup-look.json', look);
    expect(look, 'overlay observed').toBeTruthy();
    expect(look.backdrop, 'deep navy backdrop (navy-950)').toBe('rgb(6, 21, 46)');
    expect(look.backdropOpacity).toBe('1');
    expect(look.progressHidden, 'progress line is decorative').toBe(true);
    expect(look.progressFill, 'gold progress line (gold-500)').toBe('rgb(212, 164, 55)');
    expect(look.percent, 'no percentage counter').toBe(false);
    expect(look.typeLabel, 'no technical mono labels').toBe(0);
    expect(look.mono, 'no monospace type').toBe(0);
    expect(look.red, 'no red in the overlay').toEqual([]);

    // Header is interactive after hand-over.
    const header = page.locator('header').first();
    await expect.poll(() => header.evaluate((el) => getComputedStyle(el).pointerEvents)).toBe('auto');
    await expect.poll(() => header.evaluate((el) => getComputedStyle(el).opacity)).toBe('1');
    await header.getByRole('link', { name: 'About', exact: true }).click({ trial: true });
    expect(await page.locator('main#main').evaluate((el) => getComputedStyle(el).opacity)).not.toBe('0');

    // Same tab, no query: sessionStorage says it has been seen.
    expect(await page.evaluate(() => sessionStorage.getItem('iv-intro-v1'))).toBe('1');
    await page.goto('/', { waitUntil: 'load' });
    await page.waitForSelector('main h1');
    await page.waitForTimeout(300);
    await expect(page.locator(STARTUP_OVERLAY)).toHaveCount(0);
    await expect(page.locator('html')).not.toHaveAttribute('data-intro', /.*/);
    expect(errors, errors.join('\n')).toEqual([]);
  });

  /*
   * DEF-08: after hand-over the overlay fades out over 0.7 s (GSAP) but keeps
   * pointer events, so clicks on the now-visible header land on the overlay
   * for ~700 ms (~300 ms with reduced motion).
   */
  test('header links receive pointer hits as soon as the hand-over happens', async ({ page }, testInfo) => {
    await page.addInitScript(() => {
      window.__hit = { handover: null, firstHit: null };
      let seen = false;
      const loop = () => {
        const now = performance.now();
        const intro = document.documentElement.dataset.intro;
        if (intro === 'playing') seen = true;
        if (seen && !intro && window.__hit.handover === null) window.__hit.handover = now;
        const link = document.querySelector('header nav a[href="/about"]');
        if (link && window.__hit.handover !== null) {
          const r = link.getBoundingClientRect();
          const el = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
          if (el && link.contains(el)) window.__hit.firstHit = now;
        }
        if (window.__hit.firstHit === null) requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
    });
    await page.goto('/?intro=1');
    await page.waitForFunction(() => window.__hit.firstHit !== null, null, { timeout: 15_000 });
    const hit = await page.evaluate(() => window.__hit);
    const blocked = Math.round(hit.firstHit - hit.handover);
    testInfo.annotations.push({ type: 'timing', description: `header blocked by fading overlay for ${blocked} ms after hand-over` });
    expect(blocked, 'ms between hand-over and the first successful hit test on a header link').toBeLessThanOrEqual(100);
  });

  test('plays on the first visit of a new session without any query', async ({ page }) => {
    await page.goto('/', { waitUntil: 'commit' });
    await expect(page.locator(STARTUP_OVERLAY)).toBeAttached({ timeout: 5_000 });
    await expect(page.locator('html')).not.toHaveAttribute('data-intro', /.*/, { timeout: HANDOVER_LIMIT_MS + 2_000 });
  });

  test('no custom cursor (final round: native cursors) and html uses Lenis (contrast for the reduced-motion case)', async ({ page }) => {
    await page.goto('/?intro=0');
    await page.waitForSelector('main h1');
    await expect(page.locator('[data-cursor-root]')).toHaveCount(0);
    // The page never hides the native cursor.
    expect(await page.evaluate(() => [...document.querySelectorAll('html, body, main, header, a, button')].some((el) => getComputedStyle(el).cursor === 'none'))).toBe(false);
    await expect(page.locator('html')).toHaveClass(/\blenis\b/);
  });
});

test.describe('startup sequence (prefers-reduced-motion)', () => {
  test.use({ reducedMotion: 'reduce' });

  test('finishes in under 2.5 s, shows final text immediately, no cursor, no Lenis', async ({ page }, testInfo) => {
    await page.addInitScript(installIntroProbe);
    await page.goto('/?intro=1', { waitUntil: 'commit' });
    const overlay = page.locator(STARTUP_OVERLAY);
    await expect(overlay).toBeAttached({ timeout: 5_000 });

    // Final text from the first observation: no digits in the title, glyphs not hidden.
    const title = await overlay.locator('[data-binary-reveal]').first().evaluate((el) => ({
      digits: [...el.querySelectorAll('[data-w] > span:last-child > span')].map((s) => s.textContent).join(''),
      hiddenGlyphs: [...el.querySelectorAll('[data-i]')].filter((g) => g.style.opacity === '0').length,
      text: el.querySelector('.sr-only')?.textContent,
    }));
    expect(title.digits).toBe('');
    expect(title.hiddenGlyphs).toBe(0);
    expect(title.text).toMatch(/InnoVigil/);

    await expect(page.locator('html')).not.toHaveAttribute('data-intro', /.*/, { timeout: 4_000 });
    await expect(overlay).toHaveCount(0, { timeout: 3_000 });
    const t = await readProbe(page);
    await attachJson(testInfo, 'startup-timing-reduced.json', t);
    testInfo.annotations.push({ type: 'timing', description: `reduced: hand-over ${Math.round(t.handoverAt)} ms, unmount ${Math.round(t.unmountAt)} ms` });
    expect(t.digitsAt, 'no binary digits in reduced motion').toBeNull();
    expect(t.unmountAt, 'overlay gone in under 2.5 s').toBeLessThan(2500);

    // The page headline is final as soon as it is live.
    const h1 = await page.locator('main h1 [data-binary-reveal]').evaluate((el) => ({
      state: el.dataset.binaryState,
      hidden: [...el.querySelectorAll('[data-i]')].filter((g) => g.style.opacity === '0').length,
    }));
    expect(h1.hidden).toBe(0);
    expect(h1.state).toBe('done');

    await expect(page.locator('[data-cursor-root]')).toHaveCount(0);
    await expect(page.locator('html')).not.toHaveClass(/\blenis\b/);
  });
});

// The ?intro=1&webgl=force case lives in webgl.spec.js: it needs the full
// SwiftShader launch flags, which Playwright only allows per file.
