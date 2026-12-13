/*
 * Path-data helpers shared by the brand tests (not used at runtime).
 */

/** Tokenise SVG path data into commands and numbers. */
export function tokens(d) {
  return d.match(/[A-Za-z]|-?\d*\.?\d+(?:e[-+]?\d+)?/g) ?? [];
}

/**
 * Subpaths of an M/L/C/Z path as polylines (curves sampled), plus their end
 * points. Throws on any other command.
 */
export function subpaths(d, samples = 12) {
  const t = tokens(d);
  const out = [];
  let cur = null;
  let cmd = null;
  let i = 0;
  const num = () => {
    const v = Number(t[i++]);
    if (!Number.isFinite(v)) throw new Error(`bad number in ${d.slice(0, 40)}`);
    return v;
  };
  while (i < t.length) {
    if (/[A-Za-z]/.test(t[i])) cmd = t[i++];
    if (cmd === 'M') {
      cur = { points: [[num(), num()]], closed: false };
      out.push(cur);
      cmd = 'L'; // implicit lineto after moveto
    } else if (cmd === 'L') {
      cur.points.push([num(), num()]);
    } else if (cmd === 'C') {
      const p0 = cur.points[cur.points.length - 1];
      const c1 = [num(), num()];
      const c2 = [num(), num()];
      const p3 = [num(), num()];
      for (let k = 1; k <= samples; k++) {
        const s = k / samples;
        const u = 1 - s;
        cur.points.push([
          u * u * u * p0[0] + 3 * u * u * s * c1[0] + 3 * u * s * s * c2[0] + s * s * s * p3[0],
          u * u * u * p0[1] + 3 * u * u * s * c1[1] + 3 * u * s * s * c2[1] + s * s * s * p3[1],
        ]);
      }
    } else if (cmd === 'Z') {
      cur.closed = true;
      cmd = null;
    } else {
      throw new Error(`unexpected command ${cmd}`);
    }
  }
  return out;
}

/** Shoelace area: positive = clockwise on screen (y down). */
export function area(points) {
  let a = 0;
  for (let i = 0; i < points.length; i++) {
    const p = points[i];
    const q = points[(i + 1) % points.length];
    a += p[0] * q[1] - q[0] * p[1];
  }
  return a / 2;
}

function segmentsCross(a, b, c, d) {
  const orient = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  const d1 = orient(c, d, a);
  const d2 = orient(c, d, b);
  const d3 = orient(a, b, c);
  const d4 = orient(a, b, d);
  return d1 * d2 < 0 && d3 * d4 < 0;
}

/** True when a closed polyline crosses itself (adjacent segments ignored). */
export function selfIntersects(points) {
  const n = points.length;
  for (let i = 0; i < n; i++) {
    const a = points[i];
    const b = points[(i + 1) % n];
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue;
      if (segmentsCross(a, b, points[j], points[(j + 1) % n])) return true;
    }
  }
  return false;
}

/** The four Phase-1 reds, which must never appear in Phase-2 brand output. */
export const PHASE1_REDS = ['#E50920', '#D1061C', '#B8061A', '#FF4D57'];
