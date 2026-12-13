import * as THREE from 'three';

/*
 * Projected-bounds framing for the camera rig (anchor option fit: 'bounds').
 *
 * The model is normalised to a bounding sphere of radius 1 around its pivot
 * (src/three/cameraModel.js). Fitting that sphere into a slot leaves the
 * model small: at the hero pose its silhouette covers only ~85 % of the sphere
 * width and ~50 % of its height. Instead, the model's vertices are rotated to
 * the anchor's resting pose (plus the extremes of the autonomous sweep),
 * projected through the stage's perspective camera, and scaled so that the
 * projected box fills `fill` of the slot. The pivot is offset so the box, not
 * the pivot, is centred in the slot.
 *
 * Orientation convention (CCTVCamera's orient group):
 *   rotation.set(roll, yaw, pitch, 'YZX'), lens along +X.
 */

const euler = new THREE.Euler();
const matrix = new THREE.Matrix4();

/** Rest pose plus the extremes of a yaw × pitch sweep (3 × 3 grid). */
export function sweepPoses({ yaw = 0, pitch = 0, roll = 0 }, { yaw: dy = 0, pitch: dp = 0 } = {}) {
  const poses = [];
  for (const a of dy ? [-dy, 0, dy] : [0]) {
    for (const b of dp ? [-dp, 0, dp] : [0]) poses.push({ yaw: yaw + a, pitch: pitch + b, roll });
  }
  return poses;
}

/** Rotates xyz `points` by every pose; returns one flat array (poses × points × 3). */
export function rotatePoints(points, poses) {
  const n = Math.floor(points.length / 3);
  const out = new Float32Array(n * 3 * poses.length);
  let k = 0;
  for (const p of poses) {
    euler.set(p.roll ?? 0, p.yaw ?? 0, p.pitch ?? 0, 'YZX');
    const e = matrix.makeRotationFromEuler(euler).elements;
    for (let i = 0; i < n; i += 1) {
      const x = points[i * 3];
      const y = points[i * 3 + 1];
      const z = points[i * 3 + 2];
      out[k++] = e[0] * x + e[4] * y + e[8] * z;
      out[k++] = e[1] * x + e[5] * y + e[9] * z;
      out[k++] = e[2] * x + e[6] * y + e[10] * z;
    }
  }
  return out;
}

/**
 * Scale and pivot offset that make the projected bounds of `rotated` fill
 * `fill` × the slot box (the limiting dimension), centred in the slot.
 *
 * Perspective: camera at (0, 0, distance) looking down −Z, slot on the z = 0
 * plane. The slot's horizontal position is used; vertically the slot is taken
 * to sit on the optical axis, so the scale does not change while the page
 * scrolls (the vertical perspective shift is a few per cent at most).
 *
 * @param {Float32Array} rotated  rotated points, model units (sphere radius 1)
 * @param {{ x: number, w: number, h: number }} slot  world-space slot box
 * @param {{ distance: number, fill?: number, bob?: number }} options
 *   bob: vertical travel of the idle bob, as a fraction of the scale
 * @returns {{ s: number, ox: number, oy: number }} world scale and pivot offset from the slot centre
 */
export function fitBounds(rotated, slot, { distance, fill = 1, bob = 0 }) {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (let i = 0; i < rotated.length; i += 3) {
    const x = rotated[i];
    const y = rotated[i + 1];
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  if (!Number.isFinite(minX) || slot.w <= 0 || slot.h <= 0) return { s: 0, ox: 0, oy: 0 };

  // Orthographic estimate, then a few fixed-point steps with perspective.
  let s = fill * Math.min(slot.w / Math.max(1e-6, maxX - minX), slot.h / Math.max(1e-6, maxY - minY + 2 * bob));
  let qx = slot.x - (s * (minX + maxX)) / 2;
  let qy = (-s * (minY + maxY)) / 2;
  const D = Number.isFinite(distance) && distance > 0 ? distance : 1e6;
  for (let iter = 0; iter < 3; iter += 1) {
    let a = Infinity;
    let b = -Infinity;
    let c = Infinity;
    let d = -Infinity;
    for (let i = 0; i < rotated.length; i += 3) {
      const k = D / Math.max(1e-3, D - s * rotated[i + 2]);
      const x = (qx + s * rotated[i]) * k;
      const y = (qy + s * rotated[i + 1]) * k;
      if (x < a) a = x;
      if (x > b) b = x;
      if (y < c) c = y;
      if (y > d) d = y;
    }
    // Centre the projected box on the slot, then scale about the slot centre.
    qx += slot.x - (a + b) / 2;
    qy -= (c + d) / 2;
    const ratio = fill * Math.min(slot.w / Math.max(1e-6, b - a), slot.h / Math.max(1e-6, d - c + 2 * bob * s));
    s *= ratio;
    qx = slot.x + (qx - slot.x) * ratio;
    qy *= ratio;
  }
  return { s, ox: qx - slot.x, oy: qy };
}

const r = (v, p) => Math.round((v ?? 0) * p);

/**
 * Cached fitter for one model. Rotated point sets are cached per pose, fits per
 * pose and slot size, so per-frame calls during scrolling are map lookups.
 */
export function createFitter(points) {
  const rotations = new Map();
  const fits = new Map();
  return function fit(pose, sweep, slot, options) {
    const pk = `${r(pose.yaw, 1e3)}|${r(pose.pitch, 1e3)}|${r(pose.roll, 1e3)}|${r(sweep.yaw, 1e3)}|${r(sweep.pitch, 1e3)}`;
    const fk = `${pk}|${r(slot.x, 100)}|${r(slot.w, 100)}|${r(slot.h, 100)}|${r(options.fill, 1e3)}|${r(options.bob, 1e3)}|${r(options.distance, 10)}`;
    let hit = fits.get(fk);
    if (hit) return hit;
    let rotated = rotations.get(pk);
    if (!rotated) {
      if (rotations.size > 24) rotations.clear();
      rotated = rotatePoints(points, sweepPoses(pose, sweep));
      rotations.set(pk, rotated);
    }
    if (fits.size > 96) fits.clear();
    hit = fitBounds(rotated, slot, options);
    fits.set(fk, hit);
    return hit;
  };
}
