/*
 * Minimal vector helpers used to construct the InnoVigil marks.
 * Pure functions, no DOM, no dependencies: safe to import from Node scripts,
 * Vitest and the browser.
 *
 * A contour is an array of segments. Each segment carries absolute points:
 *   line  -> [p0, p1]
 *   cubic -> [p0, c1, c2, p3]
 * Points are [x, y] in SVG (y-down) space.
 */

export const DEG = Math.PI / 180;

export function fmt(n) {
  const v = Math.round(n * 100) / 100;
  return Object.is(v, -0) ? '0' : String(v);
}

const pt = (p) => `${fmt(p[0])} ${fmt(p[1])}`;

export const line = (a, b) => [a, b];

/** Circular arc as cubic segments (each <= 90deg). Angles in radians, y-down. */
export function arc(cx, cy, r, a0, a1) {
  const total = a1 - a0;
  const n = Math.max(1, Math.ceil(Math.abs(total) / (Math.PI / 2) - 1e-9));
  const step = total / n;
  const k = (4 / 3) * Math.tan(step / 4);
  const segs = [];
  for (let i = 0; i < n; i++) {
    const t0 = a0 + step * i;
    const t1 = t0 + step;
    const p0 = [cx + r * Math.cos(t0), cy + r * Math.sin(t0)];
    const p3 = [cx + r * Math.cos(t1), cy + r * Math.sin(t1)];
    const c1 = [p0[0] - k * r * Math.sin(t0), p0[1] + k * r * Math.cos(t0)];
    const c2 = [p3[0] + k * r * Math.sin(t1), p3[1] - k * r * Math.cos(t1)];
    segs.push([p0, c1, c2, p3]);
  }
  return segs;
}

/** Normalise an angle delta into (-PI, PI]. */
export function shortDelta(a0, a1) {
  let d = a1 - a0;
  while (d <= -Math.PI) d += 2 * Math.PI;
  while (d > Math.PI) d -= 2 * Math.PI;
  return d;
}

const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

export function cubicPoint(seg, t) {
  const [p0, p1, p2, p3] = seg;
  const a = lerp(p0, p1, t);
  const b = lerp(p1, p2, t);
  const c = lerp(p2, p3, t);
  const d = lerp(a, b, t);
  const e = lerp(b, c, t);
  return lerp(d, e, t);
}

export function splitCubic(seg, t) {
  const [p0, p1, p2, p3] = seg;
  const a = lerp(p0, p1, t);
  const b = lerp(p1, p2, t);
  const c = lerp(p2, p3, t);
  const d = lerp(a, b, t);
  const e = lerp(b, c, t);
  const m = lerp(d, e, t);
  return [
    [p0, a, d, m],
    [m, e, c, p3],
  ];
}

export function subCubic(seg, t0, t1) {
  if (t0 <= 0 && t1 >= 1) return seg;
  const [left] = splitCubic(seg, t1);
  if (t0 <= 0) return left;
  return splitCubic(left, t0 / t1)[1];
}

/** Parameter where a cubic monotonic in `axis` (0 = x, 1 = y) reaches `value`. */
export function cubicTAt(seg, axis, value) {
  let lo = 0;
  let hi = 1;
  const rising = seg[3][axis] > seg[0][axis];
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    const v = cubicPoint(seg, mid)[axis];
    if (v < value === rising) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

export const reverseSeg = (seg) => [...seg].reverse();
export const reverseContour = (segs) => [...segs].reverse().map(reverseSeg);

export function translateContour(segs, dx, dy) {
  return segs.map((seg) => seg.map((p) => [p[0] + dx, p[1] + dy]));
}

/** Polygon from consecutive points (closed). */
export function polygon(points) {
  return points.map((p, i) => line(p, points[(i + 1) % points.length]));
}

/** Serialise one or more closed contours into an SVG path string (M/L/C/Z only). */
export function toPath(...contours) {
  return contours
    .map((segs) => {
      const clean = segs.filter((s) => s.length === 4 || Math.hypot(s[1][0] - s[0][0], s[1][1] - s[0][1]) > 1e-6);
      let d = `M ${pt(clean[0][0])}`;
      clean.forEach((s, i) => {
        // The closing line back to the start is implied by Z.
        if (s.length === 2) {
          if (i === clean.length - 1 && Math.hypot(s[1][0] - clean[0][0][0], s[1][1] - clean[0][0][1]) < 1e-6) return;
          d += ` L ${pt(s[1])}`;
        } else {
          d += ` C ${pt(s[1])} ${pt(s[2])} ${pt(s[3])}`;
        }
      });
      return `${d} Z`;
    })
    .join(' ');
}

/** Signed area (positive = clockwise on screen, y-down) using segment end points and curve samples. */
export function signedArea(segs) {
  const pts = [];
  for (const s of segs) {
    if (s.length === 2) pts.push(s[0]);
    else for (let i = 0; i < 8; i++) pts.push(cubicPoint(s, i / 8));
  }
  let a = 0;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    const q = pts[(i + 1) % pts.length];
    a += p[0] * q[1] - q[0] * p[1];
  }
  return a / 2;
}
