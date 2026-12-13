import { describe, expect, it } from 'vitest';
import { CREST_LAYERS, CREST_ORIGIN, CREST_SMALL_VIEWBOX, CREST_VIEWBOX, crestParts, crestPartsSmall } from './crest.js';
import { area, selfIntersects, subpaths } from './testing.js';

const SHAPE_ONLY = /^[MLCZ0-9.\s-]+$/;
// Parts whose second subpath is a hole (wound anticlockwise).
const WITH_HOLE = new Set(['shieldBorder', 'cameraIris']);

const masters = { full: crestParts, small: crestPartsSmall };

describe('crest viewBox', () => {
  it('is finite and positive, with the original-artwork origin recorded', () => {
    for (const vb of [CREST_VIEWBOX, CREST_SMALL_VIEWBOX]) {
      for (const v of Object.values(vb)) expect(Number.isFinite(v)).toBe(true);
      expect(vb.width).toBeGreaterThan(300);
      expect(vb.height).toBeGreaterThan(300);
    }
    expect(Number.isFinite(CREST_ORIGIN.x) && Number.isFinite(CREST_ORIGIN.y)).toBe(true);
  });
});

describe.each(Object.entries(masters))('%s master paths', (master, parts) => {
  const entries = Object.entries(parts);

  it('has the documented parts', () => {
    for (const k of ['shieldOuter', 'shieldInner', 'shieldBorder', 'facetLeft', 'facetRight', 'letterI', 'letterV', 'cameraHood', 'cameraBody', 'cameraLensRing', 'cameraLens', 'cameraGlint', 'orbitFront', 'orbitGap']) {
      expect(parts[k], k).toBeTypeOf('string');
    }
    if (master === 'full') for (const k of ['cameraArm', 'cameraMount', 'cameraIris', 'orbitEdge', 'orbitBack']) expect(parts[k], k).toBeTypeOf('string');
  });

  it.each(entries)('%s uses absolute M/L/C/Z only and closes every subpath', (_k, d) => {
    expect(d.startsWith('M ')).toBe(true);
    expect(d.endsWith('Z')).toBe(true);
    expect(SHAPE_ONLY.test(d)).toBe(true);
    expect(d).not.toMatch(/NaN|Infinity/);
    const subs = subpaths(d);
    expect(subs.length).toBeGreaterThan(0);
    for (const s of subs) expect(s.closed).toBe(true);
    expect((d.match(/M/g) ?? []).length).toBe((d.match(/Z/g) ?? []).length);
  });

  it.each(entries)('%s winds clockwise, holes anticlockwise', (k, d) => {
    const [outer, ...rest] = subpaths(d);
    expect(area(outer.points)).toBeGreaterThan(0);
    if (WITH_HOLE.has(k)) {
      expect(rest).toHaveLength(1);
      expect(area(rest[0].points)).toBeLessThan(0);
    } else {
      expect(rest).toHaveLength(0);
    }
  });

  it.each(entries)('%s does not self-intersect', (_k, d) => {
    for (const s of subpaths(d, 24)) expect(selfIntersects(s.points)).toBe(false);
  });

  it.each(entries)('%s stays inside the viewBox', (_k, d) => {
    for (const s of subpaths(d))
      for (const [x, y] of s.points) {
        expect(x).toBeGreaterThanOrEqual(-0.01);
        expect(y).toBeGreaterThanOrEqual(-0.01);
        expect(x).toBeLessThanOrEqual(CREST_VIEWBOX.width + 0.01);
        expect(y).toBeLessThanOrEqual(CREST_VIEWBOX.height + 0.01);
      }
  });
});

describe('crest structure', () => {
  it('lists every full-master part in the layer order, gap excluded', () => {
    const painted = new Set(CREST_LAYERS.map((l) => l.part));
    for (const k of Object.keys(crestParts)) {
      if (k === 'orbitGap' || k === 'shieldOuter' || k === 'shieldInner') continue;
      expect(painted.has(k), k).toBe(true);
    }
    for (const l of CREST_LAYERS) expect(crestParts[l.part], l.part).toBeTypeOf('string');
  });

  it('splits the panel into two facets on the shield axis', () => {
    const [left] = subpaths(crestParts.facetLeft);
    const [right] = subpaths(crestParts.facetRight);
    const [inner] = subpaths(crestParts.shieldInner);
    const sum = area(left.points) + area(right.points);
    expect(sum / area(inner.points)).toBeCloseTo(1, 2);
    // symmetric shield: the facets are mirror images of similar size
    expect(area(left.points) / area(right.points)).toBeCloseTo(1, 1);
  });

  it('keeps the small master heavier than the full master', () => {
    const band = (parts) => {
      const [o, i] = subpaths(parts.shieldBorder);
      return area(o.points) + area(i.points);
    };
    expect(band(crestPartsSmall)).toBeGreaterThan(band(crestParts) * 1.4);
    const ink = (d) => area(subpaths(d)[0].points);
    expect(ink(crestPartsSmall.letterI)).toBeGreaterThan(ink(crestParts.letterI));
    expect(ink(crestPartsSmall.letterV)).toBeGreaterThan(ink(crestParts.letterV));
    for (const k of ['orbitEdge', 'orbitBack', 'cameraMount', 'cameraArm', 'cameraIris']) expect(crestPartsSmall[k], k).toBeUndefined();
  });
});
