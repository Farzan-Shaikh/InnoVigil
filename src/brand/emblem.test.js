import { describe, expect, it } from 'vitest';
import {
  EMBLEM_SMALL_VIEWBOX,
  EMBLEM_VIEWBOX,
  WORDMARK_VIEWBOX,
  emblemLensPath,
  emblemParts,
  emblemPartsSmall,
  wordmarkPaths,
} from './emblem.js';
import { LOCKUP_RULES, lockupLayout } from './lockup.js';

const ALLOWED = /^[MLHVCQAZmlhvcqaz0-9.,\s-]+$/;
const SHAPE_ONLY = /^[MLCZ0-9.\s-]+$/;

const shapePaths = {
  shield: emblemParts.shield,
  letterI: emblemParts.letterI,
  letterV: emblemParts.letterV,
  smallShield: emblemPartsSmall.shield,
  smallI: emblemPartsSmall.letterI,
  smallV: emblemPartsSmall.letterV,
  ...Object.fromEntries(wordmarkPaths.map((d, i) => [`glyph${i}`, d])),
};
const allPaths = { ...shapePaths, lens: emblemLensPath };

/** End points of each subpath (M/L/C only), for winding and bounds checks. */
function subpaths(d) {
  const tokens = d.match(/[A-Za-z]|-?\d*\.?\d+(?:e-?\d+)?/g);
  const out = [];
  let cur = null;
  let cmd = null;
  const take = (k) => tokens.splice(0, k).map(Number);
  while (tokens.length) {
    if (/[A-Za-z]/.test(tokens[0])) cmd = tokens.shift();
    if (cmd === 'M') {
      cur = [take(2)];
      out.push(cur);
    } else if (cmd === 'L') cur.push(take(2));
    else if (cmd === 'C') cur.push(take(6).slice(4));
    else if (cmd === 'Z') cur = null;
    else throw new Error(`unexpected command ${cmd}`);
  }
  return out;
}

const area = (pts) => pts.reduce((a, p, i) => {
  const q = pts[(i + 1) % pts.length];
  return a + p[0] * q[1] - q[0] * p[1];
}, 0) / 2;

describe('emblem and wordmark paths', () => {
  it.each(Object.entries(allPaths))('%s starts with M, ends with Z and uses allowed commands', (_name, d) => {
    expect(typeof d).toBe('string');
    expect(d.startsWith('M')).toBe(true);
    expect(/[Zz]$/.test(d)).toBe(true);
    expect(ALLOWED.test(d)).toBe(true);
    expect(d).not.toMatch(/NaN|Infinity/);
  });

  it.each(Object.entries(allPaths))('%s closes every subpath', (_name, d) => {
    expect((d.match(/M/g) ?? []).length).toBe((d.match(/Z/g) ?? []).length);
  });

  it.each(Object.entries(shapePaths))('%s uses absolute M/L/C/Z only (three.js friendly)', (_name, d) => {
    expect(SHAPE_ONLY.test(d)).toBe(true);
  });

  it.each(Object.entries(shapePaths))('%s winds clockwise on screen, holes anticlockwise', (_name, d) => {
    const [outer, ...holes] = subpaths(d);
    expect(area(outer)).toBeGreaterThan(0);
    for (const h of holes) expect(area(h)).toBeLessThan(0);
  });

  it('keeps emblem geometry inside its viewBox', () => {
    for (const [key, d] of Object.entries({ s: emblemParts.shield, i: emblemParts.letterI, v: emblemParts.letterV })) {
      for (const [x, y] of subpaths(d).flat()) {
        expect(x, key).toBeGreaterThanOrEqual(-0.01);
        expect(y, key).toBeGreaterThanOrEqual(-0.01);
        expect(x, key).toBeLessThanOrEqual(EMBLEM_VIEWBOX.width + 0.01);
        expect(y, key).toBeLessThanOrEqual(EMBLEM_VIEWBOX.height + 0.01);
      }
    }
    const { cx, cy, r } = emblemParts.lens;
    expect(cx + r).toBeLessThanOrEqual(EMBLEM_VIEWBOX.width + 0.01);
    expect(cy - r).toBeGreaterThanOrEqual(-0.01);
    expect(EMBLEM_SMALL_VIEWBOX.width).toBeGreaterThan(0);
  });

  it('draws one path per INNOVIGIL glyph, inside the wordmark viewBox', () => {
    expect(wordmarkPaths).toHaveLength(9);
    for (const d of wordmarkPaths) {
      for (const [x, y] of subpaths(d).flat()) {
        expect(x).toBeGreaterThanOrEqual(-0.01);
        expect(x).toBeLessThanOrEqual(WORDMARK_VIEWBOX.width + 0.01);
        expect(y).toBeGreaterThanOrEqual(-0.01);
        expect(y).toBeLessThanOrEqual(WORDMARK_VIEWBOX.height + 0.01);
      }
    }
    // O is the only glyph with a counter.
    expect(subpaths(wordmarkPaths[3])).toHaveLength(2);
  });
});

describe('lockup layout', () => {
  it('follows the lockup proportions', () => {
    const L = lockupLayout();
    expect(L.emblem.height / 100).toBeCloseTo(LOCKUP_RULES.emblemToCap, 2);
    expect((L.wordmark.x - L.emblem.width) / L.emblem.width).toBeCloseTo(LOCKUP_RULES.gapToEmblemWidth, 2);
    expect(L.viewBox.width).toBeGreaterThan(L.viewBox.height * 4);
  });

  it('adds a descriptor line only on request', () => {
    expect(lockupLayout().descriptor).toBeNull();
    const D = lockupLayout({ descriptor: true }).descriptor;
    expect(D.text).toBe('TECHNOLOGIES');
    expect(D.y).toBeLessThanOrEqual(lockupLayout({ descriptor: true }).viewBox.height);
  });
});
