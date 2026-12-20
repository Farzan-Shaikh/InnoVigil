// Solutions accordion (src/pages/Solutions.jsx): positions, not just state.
//
// Desktop (≥ 1024 px): a clicked header stays where it was clicked while the open
// panel above it closes and its own panel opens. Near an edge it moves only far
// enough to clear the fixed site header and show the first two lines of the
// summary. Phones and tablets keep their behaviour: a click never scrolls the page.
//
// The spec never brings a result back into view before measuring it. Rows are
// placed with the mouse wheel (through Lenis, as a visitor would) or a measured
// window scroll; the visible plus is clicked with page.mouse at measured
// coordinates; keyboard activation uses focus({ preventScroll: true }). Every frame
// after a click is sampled, and positions are checked again once Lenis, the panel
// transitions and the row photograph have settled.
import { test, expect } from '@playwright/test';
import { solutions } from '../../src/content/solutions.js';
import { attachJson, open, trackErrors, waitForTransition } from './helpers.js';

const IDS = solutions.map((s) => s.id);
const HOLD = 8; // px a header clicked at a safe position may move
const GAP = 12; // px a clicked header keeps below the fixed header, at least (the page uses 16)

const DESKTOPS = [
  { width: 1536, height: 776 },
  { width: 1366, height: 768 },
  { width: 1440, height: 900 },
  { width: 1024, height: 768 },
];

// ---------------------------------------------------------------- helpers

/** Resolves once Lenis is idle, no panel height transition runs and scrollY has held for `frames` frames. */
async function settle(page, { frames = 6, timeout = 20_000 } = {}) {
  await page.evaluate(
    ({ frames: needed, timeout: limit }) =>
      new Promise((resolve, reject) => {
        const start = performance.now();
        let last = window.scrollY;
        let still = 0;
        const tick = () => {
          const smooth = document.documentElement.classList.contains('lenis-smooth');
          const moving = [...document.querySelectorAll('[id^="solution-panel-"]')].some((p) =>
            p.getAnimations().some((a) => a.playState === 'running'),
          );
          still = !smooth && !moving && Math.abs(window.scrollY - last) < 0.5 ? still + 1 : 0;
          last = window.scrollY;
          if (still >= needed) resolve();
          else if (performance.now() - start > limit) reject(new Error('the page did not settle'));
          else requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }),
    { frames, timeout },
  );
}

/** Top of row `id`'s header in the viewport. */
const topOf = (page, id) => page.evaluate((i) => document.getElementById(`solution-button-${i}`).getBoundingClientRect().top, id);

/** Wheel-scrolls (through Lenis, as a visitor would) until row `id`'s header is at viewport y ≈ `y`. Returns its top. */
async function wheelTo(page, id, y, { tolerance = 6 } = {}) {
  const { width, height } = page.viewportSize();
  await page.mouse.move(width / 2, height / 2);
  for (let i = 0; i < 30; i += 1) {
    const delta = (await topOf(page, id)) - y;
    if (Math.abs(delta) <= tolerance) break;
    await page.mouse.wheel(0, Math.max(-900, Math.min(900, delta)));
    await settle(page);
  }
  await settle(page);
  const top = await topOf(page, id);
  expect(Math.abs(top - y), `${id} placed at y≈${Math.round(y)} (is ${top.toFixed(1)})`).toBeLessThanOrEqual(tolerance + 2);
  return top;
}

/** Measured window scroll (native scrolling, phones): row `id`'s header at viewport y. */
async function scrollRowTo(page, id, y) {
  await page.evaluate(
    ({ i, at }) => {
      const top = document.getElementById(`solution-button-${i}`).getBoundingClientRect().top;
      window.scrollTo({ top: window.scrollY + top - at, behavior: 'instant' });
    },
    { i: id, at: y },
  );
  await settle(page);
  return topOf(page, id);
}

/**
 * Starts sampling every frame (each header's top, scrollY, the fixed header) and
 * records every activation of an accordion header (pointer or keyboard) with the
 * header's top at that moment, measured before the page reacts to it.
 */
async function record(page) {
  await page.evaluate(() => {
    const rec = (window.__acc = { frames: [], clicks: [], on: true });
    if (!window.__accListening) {
      window.__accListening = true;
      document.addEventListener(
        'click',
        (e) => {
          const b = e.target.closest?.('[data-accordion-button]');
          if (!b || !window.__acc?.on) return;
          window.__acc.clicks.push({
            id: b.id.replace('solution-button-', ''),
            top: b.getBoundingClientRect().top,
            scrollY: window.scrollY,
            t: performance.now(),
            smooth: document.documentElement.classList.contains('lenis-smooth'),
            running: [...document.querySelectorAll('[id^="solution-panel-"]')].some((p) => p.getAnimations().some((a) => a.playState === 'running')),
          });
        },
        true,
      );
    }
    const buttons = [...document.querySelectorAll('[data-accordion-button]')];
    const header = document.querySelector('header');
    const tick = () => {
      if (!rec.on) return;
      rec.frames.push({
        t: performance.now(),
        scrollY: window.scrollY,
        headerH: header.getBoundingClientRect().height,
        tops: Object.fromEntries(buttons.map((b) => [b.id.replace('solution-button-', ''), b.getBoundingClientRect().top])),
      });
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}

async function stopRecording(page) {
  return page.evaluate(() => {
    window.__acc.on = false;
    return { frames: window.__acc.frames, clicks: window.__acc.clicks };
  });
}

/** Frames painted after activation `i`, up to the next activation. */
function framesAfter(rec, i) {
  const from = rec.clicks[i].t;
  const to = rec.clicks[i + 1]?.t ?? Infinity;
  return rec.frames.filter((f) => f.t > from && f.t < to);
}

/** A point on the visible part of row `id`'s header (the plus, kept clear of the fixed header and the viewport edge). */
async function plusPoint(page, id) {
  return page.evaluate((i) => {
    const b = document.getElementById(`solution-button-${i}`);
    const r = b.getBoundingClientRect();
    const plus = b.querySelector(':scope > span[aria-hidden="true"]:last-child').getBoundingClientRect();
    // The header's whole box, even while it is hidden: it may be sliding back in.
    const covered = document.querySelector('header').getBoundingClientRect().height;
    const x = plus.left + plus.width / 2;
    const y = Math.min(Math.max(plus.top + plus.height / 2, Math.max(r.top, covered) + 6), Math.min(r.bottom, document.documentElement.clientHeight) - 6);
    const hit = document.elementFromPoint(x, y);
    return { x, y, hits: Boolean(hit && b.contains(hit)) };
  }, id);
}

/** Real pointer click on the visible plus of row `id` (no scrolling into view). */
async function clickPlus(page, id) {
  const p = await plusPoint(page, id);
  expect(p.hits, `the point clicked on ${id} is its visible header`).toBe(true);
  await page.mouse.click(p.x, p.y);
}

/** Keyboard activation of row `id` (focus without scrolling, then the key). */
async function press(page, id, key) {
  await page.evaluate((i) => document.getElementById(`solution-button-${i}`).focus({ preventScroll: true }), id);
  await page.keyboard.press(key);
}

const ACTIVATIONS = {
  'pointer click on the plus': (page, id) => clickPlus(page, id),
  Enter: (page, id) => press(page, id, 'Enter'),
  Space: (page, id) => press(page, id, 'Space'),
};

/** Layout of row `id`: header box, fixed header height, viewport, summary position and line height. */
async function layoutOf(page, id) {
  return page.evaluate((i) => {
    const b = document.getElementById(`solution-button-${i}`).getBoundingClientRect();
    const summary = document.querySelector(`#solution-panel-${i} p`);
    const s = summary.getBoundingClientRect();
    return {
      top: b.top,
      bottom: b.bottom,
      height: b.height,
      headerH: document.querySelector('header').getBoundingClientRect().height,
      viewport: document.documentElement.clientHeight,
      summaryTop: s.top,
      line: Number.parseFloat(getComputedStyle(summary).lineHeight),
      scrollY: window.scrollY,
    };
  }, id);
}

/** Waits for Lenis and the transitions, then for the open row's photograph, and settles again. */
async function settleWithPhoto(page, id) {
  await settle(page);
  const opened = await page.evaluate((i) => document.getElementById(`solution-button-${i}`).getAttribute('aria-expanded') === 'true', id);
  if (opened) {
    await expect
      .poll(
        () =>
          page.evaluate((i) => {
            const img = document.querySelector(`#solution-panel-${i} [data-photo] img`);
            return Boolean(img && img.complete && img.naturalWidth > 0);
          }, id),
        { timeout: 20_000, message: `${id} photograph loaded` },
      )
      .toBe(true);
    await settle(page);
  }
}

/** Exactly `openId` (or nothing) expanded; aria-controls, inert and all ten ids intact. */
async function expectState(page, openId) {
  const rows = await page.evaluate(() =>
    [...document.querySelectorAll('[data-accordion-button]')].map((b) => {
      const panel = document.getElementById(b.getAttribute('aria-controls'));
      return {
        id: b.id.replace('solution-button-', ''),
        li: b.closest('li')?.id,
        tag: b.tagName,
        type: b.getAttribute('type'),
        expanded: b.getAttribute('aria-expanded'),
        controls: b.getAttribute('aria-controls'),
        role: panel?.getAttribute('role'),
        labelledby: panel?.getAttribute('aria-labelledby'),
        inert: panel?.hasAttribute('inert'),
      };
    }),
  );
  expect(rows.map((r) => r.id)).toEqual(IDS);
  for (const r of rows) {
    expect(r, r.id).toMatchObject({
      li: r.id,
      tag: 'BUTTON',
      type: 'button',
      controls: `solution-panel-${r.id}`,
      role: 'region',
      labelledby: `solution-button-${r.id}`,
      expanded: r.id === openId ? 'true' : 'false',
      inert: r.id !== openId,
    });
  }
  expect(rows.filter((r) => r.expanded === 'true').length).toBe(openId ? 1 : 0);
}

const spread = (values, ref) => Math.max(0, ...values.map((v) => Math.abs(v - ref)));
const round = (v) => Math.round(v * 10) / 10;

/**
 * Asserts that activation `i` kept its header within HOLD px of where it was
 * activated, on every frame until the next activation (`settledTop` too, if given).
 * Rapid activations may share a frame; only the last one must have frames of its own.
 */
function expectHeld(rec, i, settledTop) {
  const click = rec.clicks[i];
  const tops = framesAfter(rec, i).map((f) => f.tops[click.id]);
  if (i < rec.clicks.length - 1 && tops.length === 0) return;
  expect(tops.length, `frames sampled after activation ${i} (${click.id})`).toBeGreaterThan(0);
  const detail = `${click.id}: activated at ${round(click.top)}, frames ${round(Math.min(...tops))}..${round(Math.max(...tops))}${
    settledTop === undefined ? '' : `, settled ${round(settledTop)}`
  }`;
  expect(spread(tops, click.top), detail).toBeLessThanOrEqual(HOLD);
  if (settledTop !== undefined) expect(Math.abs(settledTop - click.top), detail).toBeLessThanOrEqual(HOLD);
}

// ---------------------------------------------------------------- desktop: the reported case

for (const viewport of DESKTOPS) {
  test.describe(`desktop ${viewport.width}x${viewport.height}: CCTV open, Access control at a third of the viewport`, () => {
    test.use({ viewport });
    for (const [name, activate] of Object.entries(ACTIVATIONS)) {
      test(`${name} keeps the Access control header in place (every frame and settled)`, async ({ page }, testInfo) => {
        const errors = trackErrors(page);
        await open(page, '/solutions');
        await expectState(page, 'cctv');
        await wheelTo(page, 'access-control', viewport.height / 3);
        // The reported conditions: the open CCTV panel sits directly above, ~400 px tall.
        const cctvPanel = await page.evaluate(() => document.getElementById('solution-panel-cctv').getBoundingClientRect().height);
        expect(cctvPanel).toBeGreaterThan(300);

        await record(page);
        await activate(page, 'access-control');
        await expect(page.locator('#solution-button-access-control')).toHaveAttribute('aria-expanded', 'true');
        await settleWithPhoto(page, 'access-control');
        const rec = await stopRecording(page);
        const settled = await layoutOf(page, 'access-control');
        await attachJson(testInfo, 'positions', { viewport, cctvPanel, click: rec.clicks[0], settled });

        expect(rec.clicks).toHaveLength(1);
        expectHeld(rec, 0, settled.top);
        // Readable below the fixed header, with room for the opening lines.
        expect(settled.top).toBeGreaterThanOrEqual(settled.headerH + GAP);
        expect(settled.summaryTop + 2 * settled.line).toBeLessThanOrEqual(settled.viewport);
        await expectState(page, 'access-control');
        // The photograph mounted on first open, lazy, in its reserved 3:2 frame.
        const photo = await page.evaluate(() => {
          const frame = document.querySelector('#solution-panel-access-control [data-photo]');
          const r = frame.getBoundingClientRect();
          return { ratio: r.width / r.height, loading: frame.querySelector('img').getAttribute('loading') };
        });
        expect(photo.ratio).toBeCloseTo(1.5, 1);
        expect(photo.loading).toBe('lazy');
        expect(errors, errors.join('\n')).toEqual([]);
      });
    }
  });
}

// ---------------------------------------------------------------- desktop: edges

for (const viewport of [DESKTOPS[0], DESKTOPS[3]]) {
  test.describe(`desktop ${viewport.width}x${viewport.height}: clicks near an edge`, () => {
    test.use({ viewport });

    test('a header partly under the fixed header moves just below it, from the first frame', async ({ page }) => {
      const errors = trackErrors(page);
      await open(page, '/solutions');
      const headerH = await page.evaluate(() => document.querySelector('header').getBoundingClientRect().height);
      // CCTV is still open above, so its panel also closes as Access control opens.
      await wheelTo(page, 'access-control', headerH - 46);
      await record(page);
      await clickPlus(page, 'access-control');
      await settleWithPhoto(page, 'access-control');
      const rec = await stopRecording(page);
      const l = await layoutOf(page, 'access-control');
      const tops = framesAfter(rec, 0).map((f) => f.tops['access-control']);

      expect(rec.clicks[0].top, 'started under the fixed header').toBeLessThan(headerH);
      // The whole trigger clears the header (whose space is kept even while it is hidden)…
      expect(Math.min(...tops), `frames ${round(Math.min(...tops))}..${round(Math.max(...tops))}`).toBeGreaterThanOrEqual(l.headerH + GAP - 1);
      expect(l.top).toBeGreaterThanOrEqual(l.headerH + GAP);
      // …moving only as far as needed, and not drifting afterwards.
      expect(l.top).toBeLessThanOrEqual(l.headerH + 16 + HOLD);
      expect(spread(tops, l.top)).toBeLessThanOrEqual(HOLD);
      // At least two lines of the summary are in view.
      expect(l.summaryTop + 2 * l.line).toBeLessThanOrEqual(l.viewport);
      await expectState(page, 'access-control');
      expect(errors, errors.join('\n')).toEqual([]);
    });

    test('a header at the bottom edge moves up just enough to show itself and two summary lines', async ({ page }) => {
      const errors = trackErrors(page);
      await open(page, '/solutions');
      await wheelTo(page, 'fire-life-safety', viewport.height - 70);
      await record(page);
      await clickPlus(page, 'fire-life-safety');
      await settleWithPhoto(page, 'fire-life-safety');
      const rec = await stopRecording(page);
      const l = await layoutOf(page, 'fire-life-safety');
      const tops = framesAfter(rec, 0).map((f) => f.tops['fire-life-safety']);

      expect(rec.clicks[0].top + l.height, 'started cut off at the bottom').toBeGreaterThan(l.viewport);
      expect(l.bottom).toBeLessThanOrEqual(l.viewport);
      expect(l.top).toBeGreaterThanOrEqual(l.headerH + GAP);
      const secondLine = l.summaryTop + 2 * l.line;
      expect(secondLine, 'two summary lines in view').toBeLessThanOrEqual(l.viewport);
      expect(secondLine, 'moved only as far as needed').toBeGreaterThanOrEqual(l.viewport - 16 - 2 * HOLD);
      // One move, at once: no slide and no drift while the panel opens and the photo loads.
      expect(spread(tops, l.top), `frames ${round(Math.min(...tops))}..${round(Math.max(...tops))}, settled ${round(l.top)}`).toBeLessThanOrEqual(HOLD);
      await expectState(page, 'fire-life-safety');
      expect(errors, errors.join('\n')).toEqual([]);
    });
  });
}

// ---------------------------------------------------------------- desktop: rows, switching, closing, timing

test.describe('desktop 1440x900: first, middle and last rows', () => {
  for (const id of ['cctv', 'ai-video-analytics', 'video-management']) {
    test(`${id}: opening and closing keep the header in place`, async ({ page }) => {
      const errors = trackErrors(page);
      await open(page, '/solutions');
      await wheelTo(page, id, 300);
      await record(page);
      // CCTV is open on load: the first click on it closes it.
      await clickPlus(page, id);
      await expect(page.locator(`#solution-button-${id}`)).toHaveAttribute('aria-expanded', id === 'cctv' ? 'false' : 'true');
      await settleWithPhoto(page, id);
      const first = await topOf(page, id);
      await expectState(page, id === 'cctv' ? null : id);
      await clickPlus(page, id);
      await expect(page.locator(`#solution-button-${id}`)).toHaveAttribute('aria-expanded', id === 'cctv' ? 'true' : 'false');
      await settleWithPhoto(page, id);
      const rec = await stopRecording(page);
      expectHeld(rec, 0, first);
      expectHeld(rec, 1, await topOf(page, id));
      await expectState(page, id === 'cctv' ? 'cctv' : null);
      expect(errors, errors.join('\n')).toEqual([]);
    });
  }
});

test.describe('desktop 1536x776: switching and closing', () => {
  test.use({ viewport: { width: 1536, height: 776 } });

  test('switching down then up keeps each clicked header in place, one panel open at a time', async ({ page }) => {
    const errors = trackErrors(page);
    await open(page, '/solutions');
    await wheelTo(page, 'access-control', 776 / 3);
    let rec;
    await record(page);
    await clickPlus(page, 'access-control'); // down: the CCTV panel above closes
    await settleWithPhoto(page, 'access-control');
    const down = await topOf(page, 'access-control');
    await expectState(page, 'access-control');
    await clickPlus(page, 'cctv'); // up: the Access control panel below closes
    await settleWithPhoto(page, 'cctv');
    rec = await stopRecording(page);
    expectHeld(rec, 0, down);
    expectHeld(rec, 1, await topOf(page, 'cctv'));
    await expectState(page, 'cctv');
    // Down again, from further away: CCTV is three rows above Intrusion detection.
    await wheelTo(page, 'intrusion-detection', 776 / 3);
    await record(page);
    await clickPlus(page, 'intrusion-detection');
    await settleWithPhoto(page, 'intrusion-detection');
    rec = await stopRecording(page);
    expectHeld(rec, 0, await topOf(page, 'intrusion-detection'));
    await expectState(page, 'intrusion-detection');
    expect(errors, errors.join('\n')).toEqual([]);
  });

  test('closing the open panel leaves none open and the header in place', async ({ page }) => {
    await open(page, '/solutions');
    await wheelTo(page, 'access-control', 776 / 3);
    await clickPlus(page, 'access-control');
    await settleWithPhoto(page, 'access-control');
    await record(page);
    await clickPlus(page, 'access-control');
    await expect(page.locator('#solution-button-access-control')).toHaveAttribute('aria-expanded', 'false');
    await settle(page);
    const rec = await stopRecording(page);
    expectHeld(rec, 0, await topOf(page, 'access-control'));
    await expectState(page, null);
  });

  test('rapid pointer clicks within the transition: each clicked header holds, then none open', async ({ page }) => {
    const errors = trackErrors(page);
    await open(page, '/solutions');
    // Low enough that CCTV, two headers up, is still clear of the fixed header (no edge nudge).
    await wheelTo(page, 'fire-life-safety', 776 * 0.45);
    await record(page);
    await clickPlus(page, 'fire-life-safety'); // down: CCTV closes above
    // The headers above Fire & life safety do not move from here on: click them while panels still animate.
    await clickPlus(page, 'access-control'); // up
    await clickPlus(page, 'cctv'); // up again
    await clickPlus(page, 'cctv'); // close
    await expect(page.locator('#solution-button-cctv')).toHaveAttribute('aria-expanded', 'false');
    await settle(page);
    const rec = await stopRecording(page);
    expect(rec.clicks.map((c) => c.id)).toEqual(['fire-life-safety', 'access-control', 'cctv', 'cctv']);
    expect(
      rec.clicks.slice(1).every((c) => c.running),
      `later clicks land while a panel transition runs (${rec.clicks.map((c) => Math.round(c.t - rec.clicks[0].t)).join(', ')} ms)`,
    ).toBe(true);
    for (let i = 0; i < rec.clicks.length; i += 1) expectHeld(rec, i);
    expect(Math.abs((await topOf(page, 'cctv')) - rec.clicks[3].top)).toBeLessThanOrEqual(HOLD);
    await expectState(page, null);
    expect(errors, errors.join('\n')).toEqual([]);
  });

  test('a click during the tail of a wheel scroll keeps the header where it was clicked', async ({ page }) => {
    const errors = trackErrors(page);
    await open(page, '/solutions');
    // Structured cabling: the CCTV panel is wholly above the viewport, so the browser's own
    // scroll anchoring corrects the collapse; Lenis must not write its old position back.
    await wheelTo(page, 'structured-cabling', 776 / 3 + 240);
    await page.mouse.wheel(0, 240);
    // Click while Lenis still eases the scroll (slow, but not finished).
    await page.waitForFunction(
      () =>
        new Promise((resolve) => {
          const y = window.scrollY;
          requestAnimationFrame(() => resolve(document.documentElement.classList.contains('lenis-smooth') && Math.abs(window.scrollY - y) < 3));
        }),
      null,
      { timeout: 10_000, polling: 'raf' },
    );
    await record(page);
    await clickPlus(page, 'structured-cabling');
    await settleWithPhoto(page, 'structured-cabling');
    const rec = await stopRecording(page);
    expect(rec.clicks[0].smooth, 'clicked while Lenis was still smoothing').toBe(true);
    expectHeld(rec, 0, await topOf(page, 'structured-cabling'));
    await expectState(page, 'structured-cabling');
    expect(errors, errors.join('\n')).toEqual([]);
  });
});

test.describe('desktop 1440x900: keyboard', () => {
  test('rapid Enter presses on moving headers: each activated header holds where it was', async ({ page }) => {
    await open(page, '/solutions');
    await wheelTo(page, 'access-control', 225);
    await record(page);
    await press(page, 'access-control', 'Enter'); // down: CCTV closes above
    await press(page, 'fire-life-safety', 'Enter'); // pushed down by the opening panel above it
    await press(page, 'access-control', 'Enter'); // up
    await expect(page.locator('#solution-button-access-control')).toHaveAttribute('aria-expanded', 'true');
    await settleWithPhoto(page, 'access-control');
    const rec = await stopRecording(page);
    expect(rec.clicks.map((c) => c.id)).toEqual(['access-control', 'fire-life-safety', 'access-control']);
    for (let i = 0; i < rec.clicks.length; i += 1) expectHeld(rec, i);
    expect(Math.abs((await topOf(page, 'access-control')) - rec.clicks[2].top)).toBeLessThanOrEqual(HOLD);
    await expectState(page, 'access-control');
  });

  test('ArrowUp/ArrowDown/Home/End move focus between headers; Enter and Space toggle in place', async ({ page }) => {
    const errors = trackErrors(page);
    await open(page, '/solutions');
    await wheelTo(page, 'access-control', 300);
    const focused = () => page.evaluate(() => document.activeElement?.id?.replace('solution-button-', ''));
    await page.evaluate(() => document.getElementById('solution-button-cctv').focus({ preventScroll: true }));
    const moves = [
      ['ArrowDown', 'access-control'],
      ['ArrowUp', 'cctv'],
      ['ArrowUp', IDS.at(-1)], // wraps to the last
      ['ArrowDown', 'cctv'], // and back to the first
      ['End', IDS.at(-1)],
      ['Home', 'cctv'],
      ['ArrowDown', 'access-control'],
    ];
    for (const [key, id] of moves) {
      await page.keyboard.press(key);
      await expect.poll(focused, { message: `${key} focuses ${id}` }).toBe(id);
    }
    await expectState(page, 'cctv'); // moving focus toggles nothing
    // Focusing scrolled the page (End, Home): put Access control back at a safe height with the wheel.
    await wheelTo(page, 'access-control', 300);
    expect(await focused()).toBe('access-control');
    // Enter opens Access control, Space (on CCTV, above) switches back up, Enter closes CCTV.
    await record(page);
    await page.keyboard.press('Enter');
    await settleWithPhoto(page, 'access-control');
    await expectState(page, 'access-control');
    await page.keyboard.press('ArrowUp');
    await expect.poll(focused).toBe('cctv');
    await page.keyboard.press('Space');
    await settleWithPhoto(page, 'cctv');
    await expectState(page, 'cctv');
    await page.keyboard.press('Enter');
    await settle(page);
    await expectState(page, null);
    const rec = await stopRecording(page);
    expect(rec.clicks.map((c) => c.id)).toEqual(['access-control', 'cctv', 'cctv']);
    for (let i = 0; i < rec.clicks.length; i += 1) expectHeld(rec, i);
    expect(await focused()).toBe('cctv');
    expect(errors, errors.join('\n')).toEqual([]);
  });
});

// ---------------------------------------------------------------- deep links and history

test.describe('desktop 1536x776: deep links and history', () => {
  test.use({ viewport: { width: 1536, height: 776 } });

  test('/solutions#iot opens IoT in view; a later click on another row still holds', async ({ page }) => {
    const errors = trackErrors(page);
    await open(page, '/solutions#iot');
    await expect(page.locator('#solution-button-iot')).toHaveAttribute('aria-expanded', 'true');
    await expect
      .poll(
        async () => {
          const l = await layoutOf(page, 'iot');
          return l.top >= l.headerH && l.bottom <= l.viewport;
        },
        { timeout: 10_000, message: 'IoT header in view, clear of the fixed header' },
      )
      .toBe(true);
    await settle(page);
    await expectState(page, 'iot');
    // A normal click afterwards (down: the IoT panel above closes) keeps that header in place.
    await wheelTo(page, 'command-control', 776 / 3);
    await record(page);
    await clickPlus(page, 'command-control');
    await settleWithPhoto(page, 'command-control');
    const rec = await stopRecording(page);
    expectHeld(rec, 0, await topOf(page, 'command-control'));
    await expectState(page, 'command-control');
    expect(errors, errors.join('\n')).toEqual([]);
  });

  test('Back and Forward after opening a row restore the open row and the scroll position', async ({ page }) => {
    test.setTimeout(90_000);
    const errors = trackErrors(page);
    await open(page, '/solutions');
    await wheelTo(page, 'access-control', 776 / 3);
    await clickPlus(page, 'access-control');
    await settleWithPhoto(page, 'access-control');
    const left = await layoutOf(page, 'access-control');
    // Leave through the primary navigation (a DOM click: the header may be hidden after scrolling).
    await page.evaluate(() => document.querySelector('header nav a[href="/contact"]').click());
    await waitForTransition(page, '/contact');

    for (const step of ['back', 'forward', 'back']) {
      if (step === 'back') await page.goBack();
      else await page.goForward();
      if (step === 'forward') {
        await expect(page).toHaveURL(/\/contact(\?|$)/);
        continue;
      }
      await expect(page).toHaveURL(/\/solutions(\?|$)/);
      await expect(page.locator('#solution-button-access-control')).toHaveAttribute('aria-expanded', 'true', { timeout: 10_000 });
      await expect
        .poll(() => page.evaluate(() => window.scrollY), { timeout: 10_000, message: `scroll position restored (${step})` })
        .toBeGreaterThan(left.scrollY - 3);
      await settle(page);
      const back = await layoutOf(page, 'access-control');
      expect(Math.abs(back.scrollY - left.scrollY), `scrollY ${back.scrollY} vs ${left.scrollY}`).toBeLessThanOrEqual(2);
      expect(Math.abs(back.top - left.top), `header top ${back.top} vs ${left.top}`).toBeLessThanOrEqual(HOLD);
      await expectState(page, 'access-control');
    }
    expect(errors, errors.join('\n')).toEqual([]);
  });
});

// ---------------------------------------------------------------- reduced motion

test.describe('desktop 1536x776, reduced motion (native scrolling, instant panels)', () => {
  test.use({ viewport: { width: 1536, height: 776 }, reducedMotion: 'reduce' });

  test('pointer, Enter and Space keep each clicked header in place', async ({ page }) => {
    const errors = trackErrors(page);
    await open(page, '/solutions');
    expect(await page.evaluate(() => document.documentElement.classList.contains('lenis')), 'Lenis is off').toBe(false);
    await scrollRowTo(page, 'access-control', 776 / 3);
    let rec;
    await record(page);
    await clickPlus(page, 'access-control'); // down: CCTV closes above
    await settleWithPhoto(page, 'access-control');
    rec = await stopRecording(page);
    expectHeld(rec, 0, await topOf(page, 'access-control'));
    // Fire & life safety now sits low, under the open panel: bring it up first.
    await scrollRowTo(page, 'fire-life-safety', 776 / 3);
    await record(page);
    await press(page, 'fire-life-safety', 'Enter'); // down: Access control closes above
    await settleWithPhoto(page, 'fire-life-safety');
    const b = await topOf(page, 'fire-life-safety');
    await press(page, 'access-control', 'Space'); // up: Fire & life safety closes below
    await settleWithPhoto(page, 'access-control');
    rec = await stopRecording(page);
    expectHeld(rec, 0, b);
    expectHeld(rec, 1, await topOf(page, 'access-control'));
    await expectState(page, 'access-control');
    expect(errors, errors.join('\n')).toEqual([]);
  });
});

// ---------------------------------------------------------------- phones and tablets: unchanged

/** Asserts that no frame after the activation scrolled the page. */
function expectNoScroll(rec, y0) {
  const ys = rec.frames.filter((f) => f.t > rec.clicks[0].t).map((f) => f.scrollY);
  expect(ys.length).toBeGreaterThan(0);
  expect(spread(ys, y0), `scrollY ${y0} → ${Math.min(...ys)}..${Math.max(...ys)}`).toBeLessThanOrEqual(1);
}

test.describe('phone 390x844 (touch): a tap never scrolls the page', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test('tapping Access control below the open CCTV panel', async ({ page }) => {
    const errors = trackErrors(page);
    await open(page, '/solutions');
    await scrollRowTo(page, 'access-control', 844 / 3);
    const y0 = await page.evaluate(() => window.scrollY);
    await record(page);
    const p = await plusPoint(page, 'access-control');
    expect(p.hits).toBe(true);
    await page.touchscreen.tap(p.x, p.y);
    await expect(page.locator('#solution-button-access-control')).toHaveAttribute('aria-expanded', 'true');
    await settle(page);
    const rec = await stopRecording(page);
    expectNoScroll(rec, y0);
    await expectState(page, 'access-control');
    expect(errors, errors.join('\n')).toEqual([]);
  });

  test('tapping a row at the bottom edge with every panel closed', async ({ page }) => {
    await open(page, '/solutions');
    await scrollRowTo(page, 'cctv', 844 / 4);
    const close = await plusPoint(page, 'cctv');
    await page.touchscreen.tap(close.x, close.y);
    await expect(page.locator('#solution-button-cctv')).toHaveAttribute('aria-expanded', 'false');
    await settle(page);
    await scrollRowTo(page, 'fire-life-safety', 844 - 60);
    const y0 = await page.evaluate(() => window.scrollY);
    await record(page);
    const p = await plusPoint(page, 'fire-life-safety');
    expect(p.hits).toBe(true);
    await page.touchscreen.tap(p.x, p.y);
    await expect(page.locator('#solution-button-fire-life-safety')).toHaveAttribute('aria-expanded', 'true');
    await settle(page);
    const rec = await stopRecording(page);
    expectNoScroll(rec, y0);
    await expectState(page, 'fire-life-safety');
  });
});

test.describe('tablet 1023x768 (below the desktop layout): unchanged', () => {
  test.use({ viewport: { width: 1023, height: 768 } });

  test('a click on Access control below the open CCTV panel does not scroll the page', async ({ page }) => {
    await open(page, '/solutions');
    await wheelTo(page, 'access-control', 768 / 3);
    const y0 = await page.evaluate(() => window.scrollY);
    await record(page);
    await clickPlus(page, 'access-control');
    await expect(page.locator('#solution-button-access-control')).toHaveAttribute('aria-expanded', 'true');
    await settle(page);
    const rec = await stopRecording(page);
    expectNoScroll(rec, y0);
    await expectState(page, 'access-control');
  });
});
