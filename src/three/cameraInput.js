/*
 * Touch input for the CCTV camera, shared by the camera slot (entry chunk,
 * src/components/home/CameraSlot.jsx) and the stage (src/three/CCTVCamera.jsx).
 * Plain mutable state, no three.js and no React: pointer handlers write it,
 * the stage reads it once per frame.
 *
 * A horizontal drag on the slot turns the camera; vertical gestures stay with
 * the browser (the slot has `touch-action: pan-y pinch-zoom`, so a vertical
 * swipe scrolls the page and the browser cancels the pointer). The stage
 * publishes its current interaction offset and the allowed range, so a new
 * drag continues from where the camera is and stays inside the range the
 * framing reserved for it (no clipping at any angle).
 */

export const cameraInput = {
  /** The live model is on screen at a slot: drags rotate it only then. */
  live: false,
  drag: {
    active: false,
    yaw: 0, // offset from the resting pose while dragging (radians)
    pitch: 0,
    vYaw: 0, // velocity at the last move (radians per second)
    vPitch: 0,
    movedAt: 0, // performance.now() of the last move
    releasedAt: 0, // performance.now() of the last release (0: none since the reset)
  },
  /** The rig's current interaction offset (written by the stage every frame). */
  offset: { yaw: 0, pitch: 0 },
  /** Allowed offsets for the current layout (written by the stage). */
  range: { yaw: [-0.5, 0.7], pitch: [-0.14, 0.14] },
  /** Set by the stage: renders a frame on demand (reduced motion renders only on request). */
  requestFrame: null,
  /** Incremented by reset(); a gesture that started before a reset is ignored. */
  epoch: 0,
};

/** Ends any gesture and forgets the offset (route change, the camera hiding, an orientation change). */
export function resetCameraInput() {
  const d = cameraInput.drag;
  d.active = false;
  d.yaw = 0;
  d.pitch = 0;
  d.vYaw = 0;
  d.vPitch = 0;
  d.movedAt = 0;
  d.releasedAt = 0;
  cameraInput.offset.yaw = 0;
  cameraInput.offset.pitch = 0;
  cameraInput.epoch += 1;
}

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/** Past a limit the camera follows the finger with resistance, at most `give` further. */
export function rubberBand(v, [lo, hi], give = 0.08) {
  if (v > hi) return hi + give * Math.tanh((v - hi) / give / 3);
  if (v < lo) return lo - give * Math.tanh((lo - v) / give / 3);
  return v;
}

/*
 * Gesture tuning:
 *   SLOP           px of movement before a gesture is classified
 *   AXIS           horizontal must exceed vertical by this factor to start a drag
 *   YAW_PER_WIDTH  radians of turn for a drag across the full slot width
 *   PITCH_RATIO    vertical movement during a drag tilts the lens, more gently
 */
const SLOP = 6;
const AXIS = 1.15;
const YAW_PER_WIDTH = 1.7;
const PITCH_RATIO = 0.45;
/** How far past each end of the range the rubber band can stretch (the framing reserves this room). */
export const RUBBER = { yaw: 0.08, pitch: 0.05 };

/**
 * Pointer handlers for a camera slot element. Mouse input is ignored (desktop
 * turns the camera toward the pointer instead). Returns a cleanup function.
 */
export function bindCameraDrag(el) {
  let pointerId = null;
  let start = null; // { x, y, epoch }
  let last = null; // { x, y, t }
  let dragging = false;
  let width = 1;
  let free = { yaw: 0, pitch: 0 }; // unbounded position under the finger

  const end = (e) => {
    if (e && e.pointerId !== pointerId) return;
    if (dragging) {
      const d = cameraInput.drag;
      d.active = false;
      d.releasedAt = performance.now();
      // A finger that stopped before lifting gives no momentum.
      if (d.releasedAt - d.movedAt > 70) {
        d.vYaw = 0;
        d.vPitch = 0;
      }
      cameraInput.requestFrame?.();
    }
    if (pointerId !== null && el.hasPointerCapture?.(pointerId)) el.releasePointerCapture(pointerId);
    pointerId = null;
    start = null;
    dragging = false;
  };

  const onDown = (e) => {
    if (e.pointerType === 'mouse' || !cameraInput.live || pointerId !== null) return;
    pointerId = e.pointerId;
    start = { x: e.clientX, y: e.clientY, epoch: cameraInput.epoch };
    last = { x: e.clientX, y: e.clientY, t: e.timeStamp };
    width = Math.max(120, el.getBoundingClientRect().width);
    dragging = false;
  };

  const onMove = (e) => {
    if (e.pointerId !== pointerId || !start) return;
    if (start.epoch !== cameraInput.epoch) {
      end(e);
      return;
    }
    const d = cameraInput.drag;
    if (!dragging) {
      const dx = e.clientX - start.x;
      const dy = e.clientY - start.y;
      if (Math.abs(dx) < SLOP && Math.abs(dy) < SLOP) return;
      if (Math.abs(dx) < Math.abs(dy) * AXIS) {
        // A vertical gesture: the browser scrolls the page (touch-action: pan-y).
        end(e);
        return;
      }
      dragging = true;
      el.setPointerCapture?.(pointerId);
      free = { yaw: cameraInput.offset.yaw, pitch: cameraInput.offset.pitch };
      d.active = true;
      d.vYaw = 0;
      d.vPitch = 0;
      d.yaw = free.yaw;
      d.pitch = free.pitch;
      last = { x: e.clientX, y: e.clientY, t: e.timeStamp };
    }
    const k = YAW_PER_WIDTH / width;
    const ddx = e.clientX - last.x;
    const ddy = e.clientY - last.y;
    const dt = Math.max(1, e.timeStamp - last.t) / 1000;
    free.yaw += ddx * k;
    // Finger down tilts the lens down (negative pitch).
    free.pitch -= ddy * k * PITCH_RATIO;
    const { yaw: yr, pitch: pr } = cameraInput.range;
    free.yaw = clamp(free.yaw, yr[0] - 0.6, yr[1] + 0.6);
    free.pitch = clamp(free.pitch, pr[0] - 0.3, pr[1] + 0.3);
    const yaw = rubberBand(free.yaw, yr, RUBBER.yaw);
    const pitch = rubberBand(free.pitch, pr, RUBBER.pitch);
    // Velocity from the last move, lightly smoothed (fast flicks keep their speed).
    d.vYaw = 0.7 * ((yaw - d.yaw) / dt) + 0.3 * d.vYaw;
    d.vPitch = 0.7 * ((pitch - d.pitch) / dt) + 0.3 * d.vPitch;
    d.yaw = yaw;
    d.pitch = pitch;
    d.movedAt = performance.now();
    last = { x: e.clientX, y: e.clientY, t: e.timeStamp };
    cameraInput.requestFrame?.();
  };

  // An orientation change re-lays the page out: let go.
  const onResize = () => {
    if (pointerId !== null) end({ pointerId });
  };

  el.addEventListener('pointerdown', onDown);
  el.addEventListener('pointermove', onMove);
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);
  el.addEventListener('lostpointercapture', end);
  window.addEventListener('resize', onResize);
  window.addEventListener('orientationchange', onResize);
  return () => {
    end(pointerId !== null ? { pointerId } : null);
    el.removeEventListener('pointerdown', onDown);
    el.removeEventListener('pointermove', onMove);
    el.removeEventListener('pointerup', end);
    el.removeEventListener('pointercancel', end);
    el.removeEventListener('lostpointercapture', end);
    window.removeEventListener('resize', onResize);
    window.removeEventListener('orientationchange', onResize);
  };
}
