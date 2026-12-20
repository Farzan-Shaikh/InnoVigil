import * as THREE from 'three';

/**
 * The shared stage's camera and global look (src/three/Stage.jsx), also used by
 * the still renderer (scripts/camera-fallback/) so both project and light the
 * model the same way.
 */
export const STAGE = {
  camera: { fov: 30, position: [0, 0, 20], near: 0.1, far: 80 },
  exposure: 1.05,
  ambient: 0.12,
  sun: { position: [6, 8, 6], intensity: 0.6, color: '#ffffff' },
};

/** Visible width/height of the z = depth plane for a perspective camera looking down -Z. */
export function planeAt(camera, depth = 0) {
  const dist = camera.position.z - depth;
  const h = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * dist;
  return { w: h * camera.aspect, h };
}

/** Converts a DOM rect (viewport px) into a world-space box on the z = depth plane. */
export function rectToWorld(rect, size, camera, depth = 0) {
  const plane = planeAt(camera, depth);
  return {
    x: ((rect.left + rect.width / 2) / size.width - 0.5) * plane.w,
    y: -((rect.top + rect.height / 2) / size.height - 0.5) * plane.h,
    w: (rect.width / size.width) * plane.w,
    h: (rect.height / size.height) * plane.h,
  };
}

export const smoothstep = (x) => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
};

export const easeInOutCubic = (x) => {
  const t = Math.min(1, Math.max(0, x));
  return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
};

export const easeOutCubic = (x) => 1 - (1 - Math.min(1, Math.max(0, x))) ** 3;

/** Shortest signed angle from a to b. */
export function angleDelta(a, b) {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/**
 * Blends a list of anchors by scroll: returns the pair straddling the
 * viewport focus line and the eased weight between them.
 */
export function blendAnchors(rects, focusY, maxGap = Infinity) {
  const n = rects.length;
  if (n === 0) return null;
  const centre = (r) => r.top + r.height / 2;
  if (n === 1 || centre(rects[0]) >= focusY) return { a: 0, b: 0, w: 0 };
  for (let i = 0; i < n - 1; i += 1) {
    const c0 = centre(rects[i]);
    const c1 = centre(rects[i + 1]);
    if (c0 <= focusY && c1 > focusY) {
      // Anchors far apart do not travel: the object stays with the first
      // anchor until both are off screen, then cuts to the next one.
      if (c1 - c0 > maxGap) {
        const pick = focusY - c0 < c1 - focusY ? i : i + 1;
        return { a: pick, b: pick, w: 0, cut: true };
      }
      return { a: i, b: i + 1, w: easeInOutCubic((focusY - c0) / Math.max(1, c1 - c0)) };
    }
  }
  return { a: n - 1, b: n - 1, w: 0 };
}
