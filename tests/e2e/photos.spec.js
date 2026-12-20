// Photographs (docs/PHASE2_DIRECTION.md §6.2). On the six main routes every
// rendered <img> loads once scrolled into view, and each photograph (<Photo>,
// [data-photo]) carries its manifest alt text, sits in a 4:5, 4:3, 3:2 or 16:9
// frame without rounded corners, shadows, gradients or glass, is lazy unless it
// is an interior-page hero on the first screen, and has a `sizes` value that
// matches the width it is drawn at. Also: Solutions rows mount their photograph
// on first open, and Home shows six featured solutions with photographs.
import { test, expect } from '@playwright/test';
import { featurePhotos, industryPhotos, photos, solutionPhotos } from '../../src/content/photography.js';
import { solutions } from '../../src/content/solutions.js';
import { home } from '../../src/content/pages.js';
import { attachJson, open, trackErrors } from './helpers.js';

/** Photographs each route must render (in the DOM, at any breakpoint). */
const EXPECTED = {
  // Final round: six featured solutions with photographs; the other four are text links.
  '/': home.solutions.featured.map((id) => solutionPhotos[id]),
  '/about': [featurePhotos.aboutOverview, featurePhotos.aboutApproach],
  // Row photographs mount when their accordion row first opens; the first row is open on load.
  '/solutions': [featurePhotos.solutionsHero, solutionPhotos[solutions[0].id]],
  '/industries': [featurePhotos.industriesHero, ...Object.values(industryPhotos)],
  '/leadership': [],
  '/contact': [featurePhotos.contact],
};
/** The only photographs allowed to load eagerly: interior heroes on the first screen. */
const PRIORITY = {
  '/solutions': [featurePhotos.solutionsHero],
  '/industries': [featurePhotos.industriesHero],
};
// 21:9: the full-bleed band below the Industries hero on desktop (shorter than a 16:9 screen-filler).
const RATIOS = { '4:5': 4 / 5, '4:3': 4 / 3, '3:2': 3 / 2, '16:9': 16 / 9, '21:9': 21 / 9 };
const WIDE_ONLY = { [featurePhotos.industriesHero]: ['16:9', '21:9'] };
// A portrait crop cuts the camera out of this photograph.
const LANDSCAPE_ONLY = { 'escalator-dome-camera': ['3:2', '16:9'] };
const ratioName = (w, h) => Object.keys(RATIOS).find((k) => Math.abs(w / h - RATIOS[k]) / RATIOS[k] < 0.025) ?? `${(w / h).toFixed(3)}`;

/** Scrolls each rendered <img> into view and waits for it; returns those without pixels. */
async function loadEveryImage(page) {
  const imgs = page.locator('img');
  const broken = [];
  let checked = 0;
  for (let i = 0, n = await imgs.count(); i < n; i += 1) {
    const img = imgs.nth(i);
    // Skipped: not rendered at this breakpoint, or inside a collapsed accordion panel.
    if (!(await img.evaluate((el) => el.checkVisibility() && !el.closest('[inert]')))) continue;
    await img.scrollIntoViewIfNeeded();
    const state = await img.evaluate(
      (el) =>
        new Promise((resolve) => {
          const done = () => resolve({ src: el.currentSrc || el.getAttribute('src'), natural: el.naturalWidth });
          if (el.complete) return done();
          el.addEventListener('load', done, { once: true });
          el.addEventListener('error', done, { once: true });
          window.setTimeout(done, 10_000);
        }),
    );
    checked += 1;
    if (!(state.natural > 0)) broken.push(state);
  }
  return { checked, broken };
}

/** Layout and style facts for every rendered photograph frame. */
function photoFacts() {
  return [...document.querySelectorAll('[data-photo]')]
    .filter((el) => el.checkVisibility() && !el.closest('[inert]'))
    .map((el) => {
      const img = el.querySelector('img');
      const styles = [getComputedStyle(el), getComputedStyle(img)];
      const corners = ['borderTopLeftRadius', 'borderTopRightRadius', 'borderBottomLeftRadius', 'borderBottomRightRadius'];
      return {
        id: el.dataset.photo,
        // Layout sizes: the reveal's zoom transform does not affect them.
        w: el.offsetWidth,
        h: el.offsetHeight,
        // Width the photograph is drawn at: object-fit: cover scales it past a narrower frame
        // (src/components/ui/sizes.js), and `sizes` accounts for that.
        drawn: Math.round(Math.max(img.offsetWidth, (img.offsetHeight * img.naturalWidth) / Math.max(1, img.naturalHeight))),
        // With srcset `w` descriptors this is the width `sizes` evaluated to.
        sizesWidth: img.naturalWidth,
        alt: img.getAttribute('alt'),
        loading: img.getAttribute('loading'),
        radius: styles.flatMap((cs) => corners.map((c) => cs[c])).filter((v) => v !== '0px'),
        shadow: styles.map((cs) => cs.boxShadow).filter((v) => v !== 'none'),
        gradient: styles.map((cs) => cs.backgroundImage).filter((v) => v !== 'none'),
        glass: styles.map((cs) => cs.backdropFilter).filter((v) => v && v !== 'none'),
      };
    });
}

for (const vp of [
  // Desktop with motion (reveals wipe in), phone with reduced motion (no reveal).
  { name: 'desktop 1440x900, motion', use: { viewport: { width: 1440, height: 900 } } },
  { name: 'phone 390x844, reduced motion', use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' } },
]) {
  test.describe(`photographs, ${vp.name}`, () => {
    test.use(vp.use);

    for (const [path, expected] of Object.entries(EXPECTED)) {
      test(`${path}: images load; photographs are framed, described and sized correctly`, async ({ page }, testInfo) => {
        const errors = trackErrors(page);
        await open(page, path);

        const inDom = await page.locator('[data-photo]').evaluateAll((els) => els.map((el) => el.dataset.photo));
        expect([...new Set(inDom)].sort(), 'photographs rendered on the route').toEqual([...new Set(expected)].sort());

        // Eager photographs: only an interior hero, and it starts on the first screen.
        const eager = await page.evaluate(() =>
          [...document.querySelectorAll('[data-photo] img[loading="eager"]')]
            .filter((img) => img.checkVisibility())
            .map((img) => ({ id: img.closest('[data-photo]').dataset.photo, top: Math.round(img.getBoundingClientRect().top + window.scrollY), fold: window.innerHeight })),
        );
        expect(eager.map((e) => e.id), 'eagerly loaded photographs').toEqual(PRIORITY[path] ?? []);
        for (const e of eager) expect(e.top, `${e.id} is a priority image, so it must start above the fold`).toBeLessThan(e.fold);

        const { checked, broken } = await loadEveryImage(page);
        expect(broken, 'images without pixels after scrolling into view').toEqual([]);

        const facts = await page.evaluate(photoFacts);
        await attachJson(testInfo, 'photos.json', { checked, facts });
        // Final round: the Contact photograph is desktop-only (the form comes first on phones).
        const desktopOnly = path === '/contact' && vp.use.isMobile;
        if (expected.length && !desktopOnly) expect(facts.length, 'photographs drawn at this breakpoint').toBeGreaterThan(0);
        expect(checked, 'rendered images checked').toBeGreaterThanOrEqual(facts.length);
        for (const f of facts) {
          const ratio = ratioName(f.w, f.h);
          expect.soft(Object.keys(RATIOS), `${f.id}: frame ${f.w}x${f.h} uses an allowed aspect ratio`).toContain(ratio);
          if (LANDSCAPE_ONLY[f.id]) expect.soft(LANDSCAPE_ONLY[f.id], `${f.id}: landscape frame only`).toContain(ratio);
          // 21:9 is reserved for the full-bleed band; everything else keeps the four editorial crops.
          if (ratio === '21:9') expect.soft(WIDE_ONLY[f.id] ?? [], `${f.id}: only the full-bleed band uses 21:9`).toContain(ratio);
          expect.soft(f.alt?.trim() ?? '', `${f.id}: non-empty alt text`).not.toBe('');
          expect.soft(f.alt, `${f.id}: alt text from the manifest`).toBe(photos[f.id].alt);
          expect.soft(f.alt, `${f.id}: alt text describes the frame, not InnoVigil`).not.toMatch(/innovigil/i);
          expect.soft({ radius: f.radius, shadow: f.shadow, gradient: f.gradient, glass: f.glass }, `${f.id}: plain frame`).toEqual({ radius: [], shadow: [], gradient: [], glass: [] });
          if (!(PRIORITY[path] ?? []).includes(f.id)) expect.soft(f.loading, `${f.id}: lazy`).toBe('lazy');
          // `sizes` within 10% of the drawn width (gutters are clamp()s, so the values are close approximations).
          expect.soft(f.drawn / f.sizesWidth, `${f.id}: drawn ${f.drawn}px, sizes ${f.sizesWidth}px`).toBeGreaterThan(0.9);
          expect.soft(f.drawn / f.sizesWidth, `${f.id}: drawn ${f.drawn}px, sizes ${f.sizesWidth}px`).toBeLessThan(1.1);
        }
        expect(errors, errors.join('\n')).toEqual([]);
      });
    }
  });
}

test.describe('solutions accordion photographs (desktop 1440x900)', () => {
  test.use({ reducedMotion: 'reduce' });
  test('each row mounts its photograph when first opened, in a 3:2 frame with manifest alt text', async ({ page }) => {
    await open(page, '/solutions');
    for (const s of solutions.slice(1)) await expect(page.locator(`#solution-panel-${s.id} [data-photo]`), `${s.id} closed: no photograph yet`).toHaveCount(0);
    for (const [i, s] of solutions.entries()) {
      if (i > 0) await page.locator(`#solution-button-${s.id}`).click();
      await expect(page.locator(`#solution-button-${s.id}`)).toHaveAttribute('aria-expanded', 'true');
      const frame = page.locator(`#solution-panel-${s.id} [data-photo="${solutionPhotos[s.id]}"]`);
      await frame.scrollIntoViewIfNeeded();
      const img = frame.locator('img');
      await expect.poll(() => img.evaluate((el) => el.complete && el.naturalWidth), { timeout: 10_000, message: `${s.id} photograph loads` }).toBeGreaterThan(0);
      const f = await frame.evaluate((el) => {
        const img = el.querySelector('img');
        // Cover-drawn width (see photoFacts).
        const drawn = Math.round(Math.max(img.offsetWidth, (img.offsetHeight * img.naturalWidth) / Math.max(1, img.naturalHeight)));
        return { w: el.offsetWidth, h: el.offsetHeight, drawn, sizesWidth: img.naturalWidth };
      });
      expect.soft(ratioName(f.w, f.h), `${s.id}: 3:2 frame (${f.w}x${f.h})`).toBe('3:2');
      expect.soft(f.drawn / f.sizesWidth, `${s.id}: drawn ${f.drawn}px, sizes ${f.sizesWidth}px`).toBeGreaterThan(0.9);
      expect.soft(f.drawn / f.sizesWidth, `${s.id}: drawn ${f.drawn}px, sizes ${f.sizesWidth}px`).toBeLessThan(1.1);
      await expect(img).toHaveAttribute('alt', photos[solutionPhotos[s.id]].alt);
    }
  });
});

// Final round: the hover preview of all ten solutions was replaced by six featured cards.
test.describe('home featured solutions (desktop 1440x900)', () => {
  test('six cards with their photographs, the other four as links; every one opens its Solutions row', async ({ page }) => {
    await open(page, '/');
    const cards = page.locator('main [data-solution-card]');
    expect(await cards.evaluateAll((els) => els.map((el) => el.dataset.solutionCard))).toEqual(home.solutions.featured);
    for (const id of home.solutions.featured) {
      const card = page.locator(`main [data-solution-card="${id}"]`);
      await expect(card).toHaveAttribute('href', `/solutions#${id}`);
      await expect(card.locator(`[data-photo="${solutionPhotos[id]}"] img`)).toHaveAttribute('alt', photos[solutionPhotos[id]].alt);
    }
    const hrefs = await page.locator('main section[aria-labelledby="solutions-title"] a[href^="/solutions#"]').evaluateAll((els) => els.map((a) => a.getAttribute('href')));
    expect([...new Set(hrefs)].sort()).toEqual(solutions.map((s) => `/solutions#${s.id}`).sort());
  });
});
