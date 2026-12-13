import { describe, expect, it } from 'vitest';
import { createFitter, fitBounds, rotatePoints, sweepPoses } from './framing.js';

// Corners of a box with half extents (hx, hy, hz), optionally shifted.
function box(hx, hy, hz, [cx, cy, cz] = [0, 0, 0]) {
  const out = [];
  for (const x of [-hx, hx]) for (const y of [-hy, hy]) for (const z of [-hz, hz]) out.push(cx + x, cy + y, cz + z);
  return new Float32Array(out);
}

const FAR = 1e7; // effectively orthographic

describe('sweepPoses', () => {
  it('returns the rest pose alone without a sweep, a 3 × 3 grid with one', () => {
    expect(sweepPoses({ yaw: 1, pitch: 0.5 })).toEqual([{ yaw: 1, pitch: 0.5, roll: 0 }]);
    const grid = sweepPoses({ yaw: 1, pitch: 0 }, { yaw: 0.2, pitch: 0.1 });
    expect(grid).toHaveLength(9);
    expect(grid).toContainEqual({ yaw: 1.2, pitch: 0.1, roll: 0 });
    expect(grid).toContainEqual({ yaw: 0.8, pitch: -0.1, roll: 0 });
  });
});

describe('rotatePoints', () => {
  it('rotates about Y with the rig convention (yaw)', () => {
    const [x, y, z] = rotatePoints(new Float32Array([1, 0, 0]), [{ yaw: Math.PI / 2, pitch: 0, roll: 0 }]);
    expect(x).toBeCloseTo(0, 6);
    expect(y).toBeCloseTo(0, 6);
    expect(z).toBeCloseTo(-1, 6);
  });
  it('tilts the lens axis with pitch (rotation about Z)', () => {
    const [x, y] = rotatePoints(new Float32Array([1, 0, 0]), [{ yaw: 0, pitch: Math.PI / 2, roll: 0 }]);
    expect(x).toBeCloseTo(0, 6);
    expect(y).toBeCloseTo(1, 6);
  });
});

describe('fitBounds', () => {
  it('fills the limiting dimension of the slot (orthographic)', () => {
    // 2 × 1 box in a 4 × 4 slot: width limits, scale 2.
    const pts = rotatePoints(box(1, 0.5, 0.2), [{ yaw: 0, pitch: 0, roll: 0 }]);
    const f = fitBounds(pts, { x: 0, w: 4, h: 4 }, { distance: FAR, fill: 1 });
    expect(f.s).toBeCloseTo(2, 4);
    expect(f.ox).toBeCloseTo(0, 4);
    expect(f.oy).toBeCloseTo(0, 4);
    const tall = fitBounds(pts, { x: 0, w: 10, h: 2 }, { distance: FAR, fill: 1 });
    expect(tall.s).toBeCloseTo(2, 4); // height 1 into 2
  });

  it('applies fill as a multiplier', () => {
    const pts = rotatePoints(box(1, 1, 1), [{ yaw: 0, pitch: 0, roll: 0 }]);
    const f = fitBounds(pts, { x: 0, w: 4, h: 4 }, { distance: FAR, fill: 0.5 });
    expect(f.s).toBeCloseTo(1, 4);
  });

  it('offsets the pivot so the bounds, not the pivot, are centred', () => {
    // Geometry sits to the right of and above its pivot.
    const pts = rotatePoints(box(0.5, 0.5, 0.1, [0.5, 0.25, 0]), [{ yaw: 0, pitch: 0, roll: 0 }]);
    const f = fitBounds(pts, { x: 3, w: 2, h: 2 }, { distance: FAR, fill: 1 });
    expect(f.s).toBeCloseTo(2, 4);
    expect(f.ox).toBeCloseTo(-1, 4);
    expect(f.oy).toBeCloseTo(-0.5, 4);
  });

  it('keeps the projected bounds inside the slot with perspective', () => {
    const raw = rotatePoints(box(1, 0.6, 0.8), [{ yaw: 0.3, pitch: 0.1, roll: 0 }]);
    const slot = { x: 4, w: 5, h: 5 };
    const D = 20;
    const f = fitBounds(raw, slot, { distance: D, fill: 1 });
    const ortho = fitBounds(raw, slot, { distance: FAR, fill: 1 });
    expect(f.s).toBeLessThan(ortho.s); // near parts are magnified
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (let i = 0; i < raw.length; i += 3) {
      const k = D / (D - f.s * raw[i + 2]);
      const x = (slot.x + f.ox + f.s * raw[i]) * k;
      const y = (f.oy + f.s * raw[i + 1]) * k;
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
      minY = Math.min(minY, y);
      maxY = Math.max(maxY, y);
    }
    expect(maxX - minX).toBeLessThanOrEqual(slot.w + 1e-3);
    expect(maxY - minY).toBeLessThanOrEqual(slot.h + 1e-3);
    expect((minX + maxX) / 2).toBeCloseTo(slot.x, 2);
    expect((minY + maxY) / 2).toBeCloseTo(0, 2);
    // Tight: the limiting dimension is filled.
    expect(Math.max((maxX - minX) / slot.w, (maxY - minY) / slot.h)).toBeGreaterThan(0.995);
  });

  it('leaves room for the sweep and the bob', () => {
    const pts = box(1, 0.4, 0.3);
    const fit = createFitter(pts);
    const slot = { x: 0, w: 4, h: 4 };
    const still = fit({ yaw: 0, pitch: 0, roll: 0 }, { yaw: 0, pitch: 0 }, slot, { distance: FAR, fill: 1, bob: 0 });
    const moving = fit({ yaw: 0, pitch: 0, roll: 0 }, { yaw: 0.3, pitch: 0.1 }, slot, { distance: FAR, fill: 1, bob: 0.05 });
    expect(moving.s).toBeLessThan(still.s);
  });

  it('caches fits by pose and slot size', () => {
    const fit = createFitter(box(1, 1, 1));
    const a = fit({ yaw: 0.1, pitch: 0, roll: 0 }, { yaw: 0, pitch: 0 }, { x: 0, y: 3, w: 2, h: 2 }, { distance: 20, fill: 1 });
    const b = fit({ yaw: 0.1, pitch: 0, roll: 0 }, { yaw: 0, pitch: 0 }, { x: 0, y: -3, w: 2, h: 2 }, { distance: 20, fill: 1 });
    expect(b).toBe(a); // vertical position does not change the fit
  });
});
