/*
 * Renderer-independent rig logic for the CCTV camera, shared by the live stage
 * (CCTVCamera.jsx) and the still renderer (scripts/camera-fallback/), so the
 * pre-rendered still and the first live frames are the same picture:
 *   frameAnchor()      pivot, scale and view-compensated yaw for an anchor box
 *   restPose(), entranceOffset()   the resting pose and the hand-over pose offset
 *   placeLights()      the lights that travel with the camera
 *   springStep()       the response of the camera to pointer and touch input
 * Anchor options are documented in ./anchors.js and docs/MODEL_NOTES.md.
 */

import { STILL_FADE_MS } from './cameraStills.js';

export const DEFAULT_POSE = { yaw: -2.05, pitch: -0.12, roll: 0 };

/*
 * Motion (radians, seconds).
 *
 *   sweep     idle look-around when nobody is interacting
 *   track     desktop (fine pointer, ≥ 768 px): the lens turns toward the mouse.
 *             The offset is the angle to the pointer × gain, soft-limited (tanh)
 *             into `range`, so every pointer movement anywhere on the page turns
 *             the camera (no dead zone) and it never spins. The range is
 *             asymmetric: the resting pose already faces the headline on the
 *             left, so the lens turns further toward the right half of the page.
 *             Touch screens of 768 px and wider drag within the same range.
 *   drag      phones (< 768 px): a horizontal drag on the camera turns it.
 *             `range` is the allowed offset; past it the camera follows the
 *             finger with resistance (src/three/cameraInput.js).
 *   spring    critically damped response to input (rad/s): `follow` settles a
 *             pointer move to 90 % in ~0.13 s, `release` carries a flick,
 *             `rest` brings the camera back to its resting pose when the
 *             interaction has ended (pointer idle for `idleAfter` seconds, or
 *             `returnAfter` seconds after a touch release)
 *   entrance  the hand-over pose is held while the still cross-fades, then one
 *             eased turn into the resting pose. Input is accepted from the end
 *             of the cross-fade: the turn and the input add up.
 */
export const MOTION = {
  sweep: {
    desktop: { yaw: 0.17, pitch: 0.035, speed: 0.24 },
    touch: { yaw: 0.13, pitch: 0.03, speed: 0.2 },
  },
  track: { range: { yaw: [-0.2, 0.42], pitch: [-0.19, 0.19] }, gain: 0.62, pitchGain: 0.7 },
  // Phones: further toward the visitor (+) than toward a full profile (−), which only makes the silhouette long.
  drag: { range: { yaw: [-0.32, 0.72], pitch: [-0.14, 0.14] }, friction: 0.28 },
  spring: { follow: 30, release: 14, rest: 3.2 },
  idleAfter: 3.5,
  returnAfter: 2.2,
  bob: 0.018, // vertical float, fraction of the model scale
  wobble: 0.012, // roll
  entrance: { hold: STILL_FADE_MS / 1000, seconds: 1.6 },
  ramp: 1.4, // seconds for the idle sweep to fade in after the entrance turn
};

/*
 * Fit envelope: the extremes the framing must contain, per layout, so the
 * camera never leaves its slot at any angle the visitor can reach.
 *   desktop  the idle sweep and the reachable pointer offsets (the rest pose
 *            already faces the headline, so the lens turns further toward the
 *            right half of the page than toward the left)
 *   phone    the drag range plus its rubber band
 */
export const ENVELOPE = {
  // Pointer range (and the drag range of touch screens from 768 px) plus the rubber band (cameraInput.RUBBER).
  desktop: { yaw: [-0.28, 0.5], pitch: [-0.24, 0.24] },
  // Drag range plus the rubber band.
  phone: { yaw: [-0.4, 0.8], pitch: [-0.19, 0.19] },
  fixed: { yaw: [-0.17, 0.17], pitch: [-0.035, 0.035] }, // anchors with track: false
};

/** Anchor options with the phone overrides merged in (below 768 px). */
export function anchorOptions(options, isMobile) {
  return isMobile && options.mobile ? { ...options, ...options.mobile } : options;
}

/** Allowed interaction offsets for a layout: the drag range on phones, the pointer range from 768 px. */
export function interactionRange(isMobile) {
  return isMobile ? MOTION.drag.range : MOTION.track.range;
}

/** Soft limit into an asymmetric range [lo < 0 < hi]: linear near zero, approaching the ends smoothly. */
export function limitTo(v, [lo, hi]) {
  if (v >= 0) return hi > 0 ? hi * Math.tanh(v / hi) : 0;
  return lo < 0 ? lo * Math.tanh(v / lo) : 0;
}

/** Resting pose of an anchor, as seen by the viewer (before view compensation). */
export function restPose(o) {
  return { yaw: o.yaw ?? DEFAULT_POSE.yaw, pitch: o.pitch ?? DEFAULT_POSE.pitch, roll: o.roll ?? DEFAULT_POSE.roll };
}

/** Offset of the hand-over pose from the rest pose (the still shows rest + offset; the entrance turn removes it). */
export function entranceOffset(o) {
  const e = o.entrance;
  return { yaw: e?.yaw ?? 0, pitch: e?.pitch ?? 0 };
}

/**
 * Yaw that cancels the perspective's horizontal view angle at world x: an
 * object to the right of the optical axis is seen from its left. With this
 * added, a pose reads the same anywhere on screen and at every viewport width.
 */
export function viewYaw(x, distance) {
  return -Math.atan2(x, distance);
}

/** Envelope for an anchor (after anchorOptions) in a layout. */
export function fitEnvelope(o, isMobile) {
  if (o.track === false && !isMobile) return ENVELOPE.fixed;
  return isMobile ? ENVELOPE.phone : ENVELOPE.desktop;
}

/**
 * Placement of the model in an anchor box.
 * @param {object} o  anchor options (after anchorOptions)
 * @param {{ x: number, y: number, w: number, h: number }} w  world-space slot box (rectToWorld)
 * @param {{ distance: number, fit: Function, mobile?: boolean }} env
 *   stage camera distance, createFitter(points) and the layout (phone or not)
 * @returns {{ x: number, y: number, s: number, view: number }} pivot, scale and view-compensation yaw
 */
export function frameAnchor(o, w, { distance, fit, mobile = false }) {
  const fill = o.fill ?? 0.92;
  const view = viewYaw(w.x, distance);
  let s;
  let x = w.x;
  let y = w.y;
  if (o.fit === 'sphere') {
    s = (Math.min(w.w, w.h) * fill) / 2;
  } else {
    const rest = restPose(o);
    const f = fit({ yaw: rest.yaw + view, pitch: rest.pitch, roll: rest.roll }, fitEnvelope(o, mobile), w, {
      distance,
      fill,
      bob: MOTION.bob,
      extra: [entranceOffset(o)],
    });
    s = f.s;
    x += f.ox;
    y += f.oy;
  }
  // Intentional asymmetry: fractions of the slot size (offsetY > 0 moves down, as in CSS).
  x += (o.offsetX ?? 0) * w.w;
  y -= (o.offsetY ?? 0) * w.h;
  return { x, y, s, view };
}

/**
 * Positions and intensities of the lights that travel with the camera
 * (offsets are multiples of the model scale). Writes into `out` (reused per frame).
 * @param {object} lights  CAMERA_LIGHTS (./cameraModel.js)
 * @param {{ x: number, y: number, s: number, light?: number, a?: number }} at
 *   pivot, scale, the anchor's `light` option and the appearance (0..1)
 */
export function placeLights(lights, { x, y, s, light = 0.25, a = 1 }, out = {}) {
  const put = (name, intensity, offset, distance) => {
    const o = out[name] || (out[name] = { position: [0, 0, 0], intensity: 0, distance: 0 });
    o.intensity = intensity;
    o.position[0] = x + offset[0] * s;
    o.position[1] = y + offset[1] * s;
    o.position[2] = offset[2] * s;
    o.distance = distance ?? 0;
    return o;
  };
  const { key, rim, kick, edge } = lights;
  put('key', key.intensity * a, key.offset);
  put('rim', (rim.base + light * rim.perLight) * a * s * s, rim.offset, rim.distance * s);
  put('kick', kick.intensity * a * s * s, kick.offset, kick.distance * s);
  if (edge) put('edge', edge.intensity * a, edge.offset);
  out.target = out.target || [0, 0, 0];
  out.target[0] = x;
  out.target[1] = y;
  out.target[2] = 0;
  return out;
}

/** Soft limit: linear near zero, approaching ±max smoothly. */
export function softLimit(v, max) {
  return max * Math.tanh(v / max);
}

/**
 * One step of a critically damped spring toward `target` (exact solution, so
 * it is stable and frame-rate independent at any time step).
 * @param {{ x: number, v: number }} s  state, updated in place
 * @param {number} omega  stiffness (rad/s): 90 % of a step in ~3.9 / omega seconds
 */
export function springStep(s, target, omega, dt) {
  const d = s.x - target;
  const e = Math.exp(-omega * dt);
  const k = (s.v + omega * d) * dt;
  s.x = target + (d + k) * e;
  s.v = (s.v - omega * k) * e;
  return s;
}

/**
 * Pointer tracking offsets (desktop): the angle from the resting pose to the
 * pointer, scaled by the gain and soft-limited.
 * @param {number} yawToPointer  shortest yaw angle from the resting pose to the pointer
 * @param {number} pitchToPointer  pitch angle from the resting pose to the pointer
 */
export function trackOffsets(yawToPointer, pitchToPointer, out = { yaw: 0, pitch: 0 }) {
  const { range, gain, pitchGain } = MOTION.track;
  out.yaw = limitTo(yawToPointer * gain, range.yaw);
  out.pitch = limitTo(pitchToPointer * pitchGain, range.pitch);
  return out;
}

/**
 * Ease for the entrance turn: starts and ends at rest (zero velocity), peaks
 * at ~37 % of the duration and settles slowly; no overshoot.
 */
export function entranceEase(u) {
  const g = Math.min(1, Math.max(0, u)) ** 0.7;
  return g * g * g * (g * (g * 6 - 15) + 10);
}
