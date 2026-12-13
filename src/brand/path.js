/*
 * Small vector toolkit used to construct the InnoVigil crest (src/brand/crest.js).
 * Pure functions with no DOM and no dependencies, so they run in Node scripts,
 * Vitest and the browser.
 *
 * Points are [x, y] in SVG space (y down). A contour is a closed list of
 * segments, each with absolute points:
 *   line   [p0, p1]
 *   cubic  [p0, c1, c2, p1]
 * toPath() serialises contours with absolute M / L / C / Z commands only.
 */

export const TAU = Math.PI * 2;

/* ------------------------------------------------------------------ */
/* Points                                                              */
/* ------------------------------------------------------------------ */

export const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
export const mul = (a, k) => [a[0] * k, a[1] * k];
export const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
export const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
export const unit = (v) => {
  const l = Math.hypot(v[0], v[1]) || 1;
  return [v[0] / l, v[1] / l];
};
/** Left-hand normal of a direction in y-down space (points to the right of travel on screen when clockwise). */
export const normal = (v) => unit([-v[1], v[0]]);

/** Intersection of the lines p + s*u and q + t*v (null when parallel). */
export function lineIntersection(p, u, q, v) {
  const den = u[0] * v[1] - u[1] * v[0];
  if (Math.abs(den) < 1e-12) return null;
  const s = ((q[0] - p[0]) * v[1] - (q[1] - p[1]) * v[0]) / den;
  return [p[0] + u[0] * s, p[1] + u[1] * s];
}

/* ------------------------------------------------------------------ */
/* Segments                                                            */
/* ------------------------------------------------------------------ */

export const line = (a, b) => [a, b];

/** Cubic with the same shape as the quadratic a -> q -> b. */
export const quad = (a, q, b) => [a, lerp(a, q, 2 / 3), lerp(b, q, 2 / 3), b];

export function segmentAt(seg, t) {
  if (seg.length === 2) return lerp(seg[0], seg[1], t);
  const [p0, p1, p2, p3] = seg;
  const a = lerp(p0, p1, t);
  const b = lerp(p1, p2, t);
  const c = lerp(p2, p3, t);
  return lerp(lerp(a, b, t), lerp(b, c, t), t);
}

export function segmentTangent(seg, t) {
  if (seg.length === 2) return unit(sub(seg[1], seg[0]));
  const [p0, p1, p2, p3] = seg;
  const u = 1 - t;
  const d = [
    3 * u * u * (p1[0] - p0[0]) + 6 * u * t * (p2[0] - p1[0]) + 3 * t * t * (p3[0] - p2[0]),
    3 * u * u * (p1[1] - p0[1]) + 6 * u * t * (p2[1] - p1[1]) + 3 * t * t * (p3[1] - p2[1]),
  ];
  // Degenerate handles: fall back to the chord.
  return Math.hypot(d[0], d[1]) < 1e-9 ? unit(sub(p3, p0)) : unit(d);
}

export function splitSegment(seg, t) {
  if (seg.length === 2) {
    const m = lerp(seg[0], seg[1], t);
    return [
      [seg[0], m],
      [m, seg[1]],
    ];
  }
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

/** Portion of a segment between parameters t0 < t1. */
export function subSegment(seg, t0, t1) {
  let s = seg;
  if (t1 < 1) s = splitSegment(s, t1)[0];
  if (t0 > 0) s = splitSegment(s, t0 / t1)[1];
  return s;
}

export const reverseSegment = (seg) => [...seg].reverse();
export const reverseContour = (segs) => [...segs].reverse().map(reverseSegment);
export const mapContour = (segs, fn) => segs.map((seg) => seg.map(fn));
export const translateContour = (segs, dx, dy) => mapContour(segs, (p) => [p[0] + dx, p[1] + dy]);

/** Closed polygon through points. */
export const polygon = (points) => points.map((p, i) => line(p, points[(i + 1) % points.length]));

/**
 * Closed polygon with rounded corners. radius is a number or one number per
 * corner (0 = sharp). Each rounding is a circular arc approximated by a cubic.
 */
export function roundedPolygon(points, radius) {
  const n = points.length;
  const radii = Array.isArray(radius) ? radius : points.map(() => radius);
  const corners = points.map((p, i) => {
    const r = radii[i];
    if (!r) return { a: p, b: p, seg: null };
    const prev = points[(i - 1 + n) % n];
    const next = points[(i + 1) % n];
    const u = unit(sub(prev, p));
    const v = unit(sub(next, p));
    const cos = Math.max(-1, Math.min(1, u[0] * v[0] + u[1] * v[1]));
    const theta = Math.acos(cos); // interior angle
    const cut = Math.min(r / Math.tan(theta / 2), dist(p, prev) / 2, dist(p, next) / 2);
    const a = add(p, mul(u, cut));
    const b = add(p, mul(v, cut));
    // Handle length for a circular arc of turning angle (PI - theta).
    const turn = Math.PI - theta;
    const rr = cut * Math.tan(theta / 2);
    const k = (4 / 3) * Math.tan(turn / 4) * rr;
    return { a, b, seg: [a, add(a, mul(u, -k)), add(b, mul(v, -k)), b] };
  });
  const segs = [];
  for (let i = 0; i < n; i++) {
    const c = corners[i];
    const d = corners[(i + 1) % n];
    if (c.seg) segs.push(c.seg);
    segs.push(line(c.b, d.a));
  }
  return segs;
}

/**
 * Smooth open curve through a few hand-placed nodes (centripetal Catmull-Rom,
 * converted to cubic segments). Centripetal parameterisation avoids loops and
 * overshoot between unevenly spaced nodes. Optional start/end directions fix
 * the tangent at the two ends (for example where two edges meet in a tip).
 */
export function smoothCurve(nodes, { startDir, endDir } = {}) {
  const n = nodes.length;
  if (n < 2) return [];
  // Reflected ghost nodes give natural ends.
  const P = [sub(mul(nodes[0], 2), nodes[1]), ...nodes, sub(mul(nodes[n - 1], 2), nodes[n - 2])];
  const segs = [];
  for (let i = 1; i < P.length - 2; i++) {
    const [p0, p1, p2, p3] = [P[i - 1], P[i], P[i + 1], P[i + 2]];
    const d1 = Math.max(Math.sqrt(dist(p0, p1)), 1e-6);
    const d2 = Math.max(Math.sqrt(dist(p1, p2)), 1e-6);
    const d3 = Math.max(Math.sqrt(dist(p2, p3)), 1e-6);
    const b1 = [0, 1].map(
      (k) => (d1 * d1 * p2[k] - d2 * d2 * p0[k] + (2 * d1 * d1 + 3 * d1 * d2 + d2 * d2) * p1[k]) / (3 * d1 * (d1 + d2)),
    );
    const b2 = [0, 1].map(
      (k) => (d3 * d3 * p1[k] - d2 * d2 * p3[k] + (2 * d3 * d3 + 3 * d3 * d2 + d2 * d2) * p2[k]) / (3 * d3 * (d3 + d2)),
    );
    segs.push([p1, b1, b2, p2]);
  }
  // Optional fixed end tangents (direction of travel at the first and last node).
  if (startDir) {
    const s = segs[0];
    s[1] = add(s[0], mul(unit(startDir), dist(s[0], s[3]) / 3));
  }
  if (endDir) {
    const s = segs[segs.length - 1];
    s[2] = sub(s[3], mul(unit(endDir), dist(s[0], s[3]) / 3));
  }
  return segs;
}

/* ------------------------------------------------------------------ */
/* Ellipses                                                            */
/* ------------------------------------------------------------------ */

/**
 * Ellipse { cx, cy, rx, ry, rot } (rot in degrees, clockwise on screen).
 * Parameter t in radians: point = centre + R(rot) * [rx cos t, ry sin t].
 */
export function ellipsePoint(E, t) {
  const r = (E.rot * Math.PI) / 180;
  const x = E.rx * Math.cos(t);
  const y = E.ry * Math.sin(t);
  return [E.cx + x * Math.cos(r) - y * Math.sin(r), E.cy + x * Math.sin(r) + y * Math.cos(r)];
}

/** Implicit value: < 0 inside, 0 on, > 0 outside. */
export function ellipseValue(E, p) {
  const r = (E.rot * Math.PI) / 180;
  const dx = p[0] - E.cx;
  const dy = p[1] - E.cy;
  const x = dx * Math.cos(r) + dy * Math.sin(r);
  const y = -dx * Math.sin(r) + dy * Math.cos(r);
  return (x / E.rx) ** 2 + (y / E.ry) ** 2 - 1;
}

/** Elliptical arc from parameter t0 to t1 (either direction) as cubic segments of at most 90 degrees. */
export function ellipseArc(E, t0, t1) {
  const total = t1 - t0;
  const n = Math.max(1, Math.ceil(Math.abs(total) / (Math.PI / 2) - 1e-9));
  const step = total / n;
  const k = (4 / 3) * Math.tan(step / 4);
  const r = (E.rot * Math.PI) / 180;
  const cr = Math.cos(r);
  const sr = Math.sin(r);
  const map = (x, y) => [E.cx + x * cr - y * sr, E.cy + x * sr + y * cr];
  const segs = [];
  for (let i = 0; i < n; i++) {
    const a = t0 + step * i;
    const b = a + step;
    const p0 = map(E.rx * Math.cos(a), E.ry * Math.sin(a));
    const p3 = map(E.rx * Math.cos(b), E.ry * Math.sin(b));
    const c1 = map(E.rx * (Math.cos(a) - k * Math.sin(a)), E.ry * (Math.sin(a) + k * Math.cos(a)));
    const c2 = map(E.rx * (Math.cos(b) + k * Math.sin(b)), E.ry * (Math.sin(b) - k * Math.cos(b)));
    segs.push([p0, c1, c2, p3]);
  }
  return segs;
}

/** Full ellipse as a closed contour (clockwise on screen). */
export const ellipseContour = (E) => ellipseArc(E, 0, TAU);

/**
 * Parameters t on ellipse A where it crosses ellipse B, sorted ascending in [0, 2PI).
 * Found by sampling and bisection, so it also works for near-tangent pairs.
 */
export function ellipseCrossings(A, B, samples = 2880) {
  const f = (t) => ellipseValue(B, ellipsePoint(A, t));
  const out = [];
  let t0 = 0;
  let f0 = f(0);
  for (let i = 1; i <= samples; i++) {
    const t1 = (TAU * i) / samples;
    const f1 = f(t1);
    if (f0 === 0) out.push(t0);
    else if (f0 * f1 < 0) {
      let lo = t0;
      let hi = t1;
      let flo = f0;
      for (let k = 0; k < 60; k++) {
        const mid = (lo + hi) / 2;
        const fm = f(mid);
        if (flo * fm <= 0) hi = mid;
        else {
          lo = mid;
          flo = fm;
        }
      }
      out.push((lo + hi) / 2);
    }
    t0 = t1;
    f0 = f1;
  }
  return out;
}

/** Normalise an angle into [0, 2PI). */
export const wrap = (t) => ((t % TAU) + TAU) % TAU;

/** Point on A closest in parameter to a target point (coarse search + refinement). */
export function ellipseParamNear(E, p) {
  let best = 0;
  let bestD = Infinity;
  for (let i = 0; i < 720; i++) {
    const t = (TAU * i) / 720;
    const d = dist(ellipsePoint(E, t), p);
    if (d < bestD) {
      bestD = d;
      best = t;
    }
  }
  let step = TAU / 720;
  for (let k = 0; k < 40; k++) {
    step /= 2;
    for (const t of [best - step, best + step]) {
      const d = dist(ellipsePoint(E, t), p);
      if (d < bestD) {
        bestD = d;
        best = t;
      }
    }
  }
  return wrap(best);
}

/* ------------------------------------------------------------------ */
/* Offsets and intersections                                           */
/* ------------------------------------------------------------------ */

/**
 * Approximate offset of a cubic by distance d along its normal (Tiller-Hanson:
 * offset the control polygon edges and intersect them). Positive d offsets to
 * the right of the direction of travel on screen (inwards for clockwise contours).
 */
export function offsetSegment(seg, d) {
  if (seg.length === 2) {
    const n = normal(sub(seg[1], seg[0]));
    return [add(seg[0], mul(n, d)), add(seg[1], mul(n, d))];
  }
  const [p0, p1, p2, p3] = seg;
  const e0 = sub(p1, p0);
  const e1 = sub(p2, p1);
  const e2 = sub(p3, p2);
  const n0 = normal(Math.hypot(...e0) < 1e-9 ? sub(p2, p0) : e0);
  const n1 = normal(Math.hypot(...e1) < 1e-9 ? sub(p3, p0) : e1);
  const n2 = normal(Math.hypot(...e2) < 1e-9 ? sub(p3, p1) : e2);
  const q0 = add(p0, mul(n0, d));
  const q3 = add(p3, mul(n2, d));
  const q1 = lineIntersection(add(p0, mul(n0, d)), e0, add(p1, mul(n1, d)), e1) ?? add(p1, mul(n0, d));
  const q2 = lineIntersection(add(p1, mul(n1, d)), e1, add(p2, mul(n2, d)), e2) ?? add(p2, mul(n2, d));
  return [q0, q1, q2, q3];
}

function segmentBox(seg) {
  const xs = seg.map((p) => p[0]);
  const ys = seg.map((p) => p[1]);
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
}

/** First intersection of two segments as parameters [ta, tb] (recursive subdivision), or null. */
export function intersectSegments(a, b, ta0 = 0, ta1 = 1, tb0 = 0, tb1 = 1, depth = 0) {
  const A = segmentBox(a);
  const B = segmentBox(b);
  if (A[0] > B[2] || B[0] > A[2] || A[1] > B[3] || B[1] > A[3]) return null;
  const small = Math.max(A[2] - A[0], A[3] - A[1], B[2] - B[0], B[3] - B[1]) < 1e-4;
  if (small || depth > 40) return [(ta0 + ta1) / 2, (tb0 + tb1) / 2];
  const [a0, a1] = splitSegment(a, 0.5);
  const [b0, b1] = splitSegment(b, 0.5);
  const tam = (ta0 + ta1) / 2;
  const tbm = (tb0 + tb1) / 2;
  return (
    intersectSegments(a0, b0, ta0, tam, tb0, tbm, depth + 1) ??
    intersectSegments(a0, b1, ta0, tam, tbm, tb1, depth + 1) ??
    intersectSegments(a1, b0, tam, ta1, tb0, tbm, depth + 1) ??
    intersectSegments(a1, b1, tam, ta1, tbm, tb1, depth + 1)
  );
}

/**
 * Inward offset of a closed contour of gently curved segments with sharp
 * (mitred) corners: each segment is offset, then neighbours are trimmed at
 * their crossing (or joined at the crossing of their end tangents).
 */
export function offsetContour(segs, d) {
  const off = segs.map((s) => offsetSegment(s, d));
  const n = off.length;
  const cut = off.map(() => [0, 1]);
  const joins = [];
  for (let i = 0; i < n; i++) {
    const a = off[i];
    const b = off[(i + 1) % n];
    const hit = intersectSegments(a, b);
    if (hit) {
      cut[i][1] = hit[0];
      cut[(i + 1) % n][0] = hit[1];
      joins.push(null);
    } else {
      // No crossing (outer side of a corner): extend the end tangents to a mitre.
      const pa = a[a.length - 1];
      const pb = b[0];
      const m = lineIntersection(pa, segmentTangent(a, 1), pb, segmentTangent(b, 0)) ?? lerp(pa, pb, 0.5);
      joins.push(m);
    }
  }
  const out = [];
  for (let i = 0; i < n; i++) {
    let s = subSegment(off[i], cut[i][0], cut[i][1]);
    const prevJoin = joins[(i - 1 + n) % n];
    if (prevJoin) s = [prevJoin, ...s.slice(1)];
    if (joins[i]) s = [...s.slice(0, -1), joins[i]];
    out.push(s);
  }
  // Snap shared corners exactly.
  for (let i = 0; i < n; i++) {
    const a = out[i];
    const b = out[(i + 1) % n];
    const m = lerp(a[a.length - 1], b[0], 0.5);
    a[a.length - 1] = m;
    b[0] = m;
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Measurement and serialisation                                       */
/* ------------------------------------------------------------------ */

/** Sampled points along a contour (for area, bounds and tests). */
export function sampleContour(segs, perSegment = 16) {
  const pts = [];
  for (const s of segs) {
    const k = s.length === 2 ? 1 : perSegment;
    for (let i = 0; i < k; i++) pts.push(segmentAt(s, i / k));
  }
  return pts;
}

/** Signed area: positive = clockwise on screen (y down). */
export function signedArea(segs) {
  const pts = sampleContour(segs);
  let a = 0;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    const q = pts[(i + 1) % pts.length];
    a += p[0] * q[1] - q[0] * p[1];
  }
  return a / 2;
}

export function contourBounds(...contours) {
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const c of contours)
    for (const [x, y] of sampleContour(c, 32)) {
      x0 = Math.min(x0, x);
      y0 = Math.min(y0, y);
      x1 = Math.max(x1, x);
      y1 = Math.max(y1, y);
    }
  return { x: x0, y: y0, width: x1 - x0, height: y1 - y0 };
}

export function fmt(v) {
  const r = Math.round(v * 100) / 100;
  return Object.is(r, -0) || r === 0 ? '0' : String(r);
}

const pt = (p) => `${fmt(p[0])} ${fmt(p[1])}`;

/** Serialise closed contours as one SVG path (absolute M / L / C / Z only). */
export function toPath(...contours) {
  return contours
    .map((segs) => {
      const clean = segs.filter((s) => s.length === 4 || dist(s[0], s[1]) > 1e-6);
      let d = `M ${pt(clean[0][0])}`;
      clean.forEach((s, i) => {
        if (s.length === 2) {
          // The closing line back to the start is implied by Z.
          if (i === clean.length - 1 && dist(s[1], clean[0][0]) < 1e-6) return;
          d += ` L ${pt(s[1])}`;
        } else {
          d += ` C ${pt(s[1])} ${pt(s[2])} ${pt(s[3])}`;
        }
      });
      return `${d} Z`;
    })
    .join(' ');
}
