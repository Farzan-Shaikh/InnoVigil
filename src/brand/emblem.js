/*
 * InnoVigil emblem and wordmark: the single geometry source.
 *
 * Consumed by:
 *   - src/components/brand/Emblem.jsx and Logo.jsx (inline SVG)
 *   - scripts/build-brand.mjs (static SVG, favicon, raster icons)
 *   - the WebGL stage (three.js SVGLoader / ShapePath extrusion)
 *
 * Shape paths (shield, letters, wordmark glyphs) use absolute M / L / C / Z
 * commands only; emblemLensPath is the lens as two absolute A arcs. Every
 * subpath is closed, outer contours wind clockwise on screen (y-down) and holes
 * (the O counter) wind anticlockwise. Coordinates live in the viewBox space.
 *
 * Construction notes live in docs/BRAND.md.
 */
import {
  DEG,
  arc,
  cubicPoint,
  cubicTAt,
  fmt,
  line,
  polygon,
  reverseContour,
  shortDelta,
  subCubic,
  toPath,
  translateContour,
} from './geometry.js';

/* ------------------------------------------------------------------ */
/* Emblem                                                              */
/* ------------------------------------------------------------------ */

export const EMBLEM_CONSTRUCTION = {
  width: 100, // shield outer width
  height: 112, // shield outer height (flat top to tip)
  band: 11, // constant band thickness
  shoulderRadius: 36, // outer radius of the curve where the sides turn toward the tip
  shoulderAngle: 53, // degrees swept by that curve before the straight run into the tip
  lensRadius: 9, // lens dot radius (diameter = 1.64 x band)
  lensGap: 5, // constant clearance ring between lens and the cut band ends
  lensOutset: 0.6, // optical overshoot past the shield's top and right edges (0 = flush)
  capHeight: 39, // shared cap height of I and V
  capTop: 26.5, // y of the letter tops
  stemI: 11, // I stem width (= band)
  gapIV: 5, // space between I and the V's top-left corner
  widthV: 39, // V outer width at cap height
  armV: 12, // V arm thickness measured horizontally (perpendicular ~ 11.2)
  footV: 9.5, // flat width at the V vertex
  shiftX: -1, // optical shift of the IV group away from the lens, which adds weight top-right
};

/**
 * Small-size master for 16-32 px favicons: heavier band and letters, larger
 * lens and gap so the features survive pixel rounding. Same construction.
 */
export const EMBLEM_SMALL_OVERRIDES = {
  band: 13,
  stemI: 13.5,
  armV: 15,
  capHeight: 41,
  capTop: 25,
  widthV: 41,
  gapIV: 4.5,
  footV: 10,
  lensRadius: 11,
  lensGap: 6,
  shiftX: 0,
};

function shieldContour(o) {
  const W = o.width;
  const H = o.height;
  const t = o.band;
  const r = o.shoulderRadius;
  const a = o.shoulderAngle * DEG;
  const sa = Math.sin(a);
  const ca = Math.cos(a);
  const half = W / 2;
  const ys = H - r * sa - (half - r * (1 - ca)) * (ca / sa);
  const ri = r - t;

  // Lens centre sits on the shield's corner diagonal.
  const lx = W - o.lensRadius + o.lensOutset;
  const ly = o.lensRadius - o.lensOutset;
  const cut = o.lensRadius + o.lensGap;

  const Ao = [lx - Math.sqrt(cut * cut - ly * ly), 0];
  const Ai = [lx - Math.sqrt(cut * cut - (t - ly) ** 2), t];
  const Bo = [W, ly + Math.sqrt(cut * cut - (W - lx) ** 2)];
  const Bi = [W - t, ly + Math.sqrt(cut * cut - (W - t - lx) ** 2)];

  const ang = (p) => Math.atan2(p[1] - ly, p[0] - lx);

  // Inner tip: straight inner run continued to the axis.
  const innerArcEnd = [W - r + ri * ca, ys + ri * sa];
  const sIn = (innerArcEnd[0] - half) / sa;
  const innerTip = [half, innerArcEnd[1] + sIn * ca];
  const innerArcEndL = [W - innerArcEnd[0], innerArcEnd[1]];
  const outerArcEndL = [r - r * ca, ys + r * sa];

  const segs = [
    // cut ring around the lens: top band end, outer -> inner
    ...arc(lx, ly, cut, ang(Ao), ang(Ao) + shortDelta(ang(Ao), ang(Ai))),
    // inner contour, anticlockwise
    line(Ai, [t, t]),
    line([t, t], [t, ys]),
    ...arc(r, ys, ri, Math.PI, Math.PI - a),
    line(innerArcEndL, innerTip),
    line(innerTip, innerArcEnd),
    ...arc(W - r, ys, ri, a, 0),
    line([W - t, ys], Bi),
    // cut ring around the lens: right band end, inner -> outer
    ...arc(lx, ly, cut, ang(Bi), ang(Bi) + shortDelta(ang(Bi), ang(Bo))),
    // outer contour, clockwise
    line(Bo, [W, ys]),
    ...arc(W - r, ys, r, 0, a),
    line([W - r + r * ca, ys + r * sa], [half, H]),
    line([half, H], outerArcEndL),
    ...arc(r, ys, r, Math.PI - a, Math.PI),
    line([0, ys], [0, 0]),
    line([0, 0], Ao),
  ];
  return { segs, lens: { cx: lx, cy: ly, r: o.lensRadius }, ys, innerTip };
}

function lettersIV(o) {
  const top = o.capTop;
  const base = o.capTop + o.capHeight;
  const groupW = o.stemI + o.gapIV + o.widthV;
  const x0 = (o.width - groupW) / 2 + o.shiftX;
  const I = polygon([
    [x0, top],
    [x0 + o.stemI, top],
    [x0 + o.stemI, base],
    [x0, base],
  ]);
  const V = chevron(x0 + o.stemI + o.gapIV, top, o.widthV, o.capHeight, o.armV, o.footV);
  return { I, V };
}

/** Flat-footed V: outer width w, height h, arm thickness (horizontal) arm, vertex foot width foot. */
function chevron(x, y, w, h, arm, foot) {
  const cx = x + w / 2;
  const run = w / 2 - foot / 2; // horizontal travel of the outer edge
  const crotchY = y + ((w / 2 - arm) * h) / run;
  return polygon([
    [x, y],
    [x + arm, y],
    [cx, crotchY],
    [x + w - arm, y],
    [x + w, y],
    [cx + foot / 2, y + h],
    [cx - foot / 2, y + h],
  ]);
}

export function buildEmblem(overrides = {}) {
  const o = { ...EMBLEM_CONSTRUCTION, ...overrides };
  const shield = shieldContour(o);
  const { I, V } = lettersIV(o);
  const { cx, cy, r } = shield.lens;
  // Bounds: the lens may break the silhouette when lensOutset > 0.
  const minY = Math.min(0, cy - r);
  const maxX = Math.max(o.width, cx + r);
  const dy = -minY;
  const lens = { cx: Number(fmt(cx)), cy: Number(fmt(cy + dy)), r: Number(fmt(r)) };
  return {
    viewBox: { width: Number(fmt(maxX)), height: Number(fmt(o.height + dy)) },
    parts: {
      shield: toPath(translateContour(shield.segs, 0, dy)),
      letterI: toPath(translateContour(I, 0, dy)),
      letterV: toPath(translateContour(V, 0, dy)),
      lens,
    },
    lensPath: circlePath(lens),
    construction: o,
  };
}

export function circlePath({ cx, cy, r }) {
  return `M ${fmt(cx - r)} ${fmt(cy)} A ${fmt(r)} ${fmt(r)} 0 1 1 ${fmt(cx + r)} ${fmt(cy)} A ${fmt(r)} ${fmt(r)} 0 1 1 ${fmt(cx - r)} ${fmt(cy)} Z`;
}

/* ------------------------------------------------------------------ */
/* Wordmark                                                            */
/* ------------------------------------------------------------------ */

export const WORDMARK_CONSTRUCTION = {
  cap: 100, // cap height (grid unit = 1/100 cap)
  overshoot: 2, // round glyph overshoot, top and bottom
  stem: 18, // vertical stems (I, L)
  stemN: 17, // N stems are slightly lighter so the diagonal does not clot
  bar: 15.5, // horizontal strokes (L foot, G bar)
  roundSide: 18.5, // O / G side thickness at the widest point
  roundTop: 15.5, // O / G thickness at top and bottom
  squareness: 0.64, // cubic handle ratio of the outer bowl (0.552 = ellipse)
  squarenessInner: 0.7,
  widthN: 92,
  diagN: 24, // N diagonal thickness, measured horizontally
  widthO: 110,
  widthV: 102,
  armV: 20,
  footV: 12,
  widthG: 106,
  terminalG: 30, // y of the G's horizontal terminal cut (from cap top)
  barG: 48, // y of the G bar top
  barStartG: 52, // x (from glyph left) where the G bar starts
  stemG: 16, // straight stem under the bar, below the bowl's widest point
  widthL: 72,
  // side bearings (left, right) per glyph, tight logo spacing
  sb: { I: [8, 8], N: [8, 8], O: [4.5, 4.5], V: [0, 0], G: [4.5, 8], L: [8, 0] },
  kern: {}, // pair adjustments, e.g. { OV: -1 }
};

function squircle(cx, cy, a, b, k) {
  return [
    [
      [cx, cy - b],
      [cx + k * a, cy - b],
      [cx + a, cy - k * b],
      [cx + a, cy],
    ],
    [
      [cx + a, cy],
      [cx + a, cy + k * b],
      [cx + k * a, cy + b],
      [cx, cy + b],
    ],
    [
      [cx, cy + b],
      [cx - k * a, cy + b],
      [cx - a, cy + k * b],
      [cx - a, cy],
    ],
    [
      [cx - a, cy],
      [cx - a, cy - k * b],
      [cx - k * a, cy - b],
      [cx, cy - b],
    ],
  ];
}

const glyphs = {
  I(o) {
    return { w: o.stem, contours: [polygon([[0, 0], [o.stem, 0], [o.stem, o.cap], [0, o.cap]])] };
  },
  N(o) {
    const w = o.widthN;
    const s = o.stemN;
    const d = o.diagN;
    const C = o.cap;
    const yU = ((w - s - d) / (w - d)) * C;
    const yL = (s / (w - d)) * C;
    return {
      w,
      contours: [
        polygon([
          [0, C],
          [0, 0],
          [d, 0],
          [w - s, yU],
          [w - s, 0],
          [w, 0],
          [w, C],
          [w - d, C],
          [s, yL],
          [s, C],
        ]),
      ],
    };
  },
  O(o) {
    const w = o.widthO;
    const cx = w / 2;
    const cy = o.cap / 2;
    const b = o.cap / 2 + o.overshoot;
    const outer = squircle(cx, cy, w / 2, b, o.squareness);
    const inner = squircle(cx, cy, w / 2 - o.roundSide, b - o.roundTop, o.squarenessInner);
    return { w, contours: [outer, reverseContour(inner)] };
  },
  V(o) {
    return { w: o.widthV, contours: [chevron(0, 0, o.widthV, o.cap, o.armV, o.footV)] };
  },
  G(o) {
    // Grotesk G: round bowl, horizontal terminal cut, flat bar and a straight
    // vertical stem under the bar (the "industrial" spur-less stem).
    const w = o.widthG;
    const cx = w / 2;
    const cy = o.cap / 2;
    const a = w / 2;
    const b = o.cap / 2 + o.overshoot;
    const ai = a - o.roundSide;
    const bi = b - o.roundTop;
    const k = o.squareness;
    const ki = o.squarenessInner;
    const outer = squircle(cx, cy, a, b, k);
    const inner = squircle(cx, cy, ai, bi, ki);
    const barTop = o.barG;
    const barBottom = o.barG + o.bar;
    const stemEnd = cy + o.stemG; // where the straight stem hands over to the bowl
    const stemEndIn = Math.max(barBottom, cy + o.stemG);
    // lower-right quadrants rebuilt with a straight stem
    const outerRB = [
      [cx + a, stemEnd],
      [cx + a, stemEnd + k * (cy + b - stemEnd)],
      [cx + k * a, cy + b],
      [cx, cy + b],
    ];
    const innerRB = [
      [cx + ai, stemEndIn],
      [cx + ai, stemEndIn + ki * (cy + bi - stemEndIn)],
      [cx + ki * ai, cy + bi],
      [cx, cy + bi],
    ];
    const tStart = barTop < cy ? cubicTAt(outer[0], 1, barTop) : 1;
    const pStart = barTop < cy ? cubicPoint(outer[0], tStart) : [cx + a, barTop];
    const tTermO = cubicTAt(outer[0], 1, o.terminalG);
    const tTermI = cubicTAt(inner[0], 1, o.terminalG);
    const pTermO = cubicPoint(outer[0], tTermO);
    const pTermI = cubicPoint(inner[0], tTermI);
    const segs = [
      // outer, clockwise from the bar top down and round to the terminal
      ...(barTop < cy ? [subCubic(outer[0], tStart, 1)] : []),
      line(barTop < cy ? [cx + a, cy] : pStart, [cx + a, stemEnd]),
      outerRB,
      outer[2],
      outer[3],
      subCubic(outer[0], 0, tTermO),
      // terminal cut
      line(pTermO, pTermI),
      // inner, anticlockwise back to the bar
      ...reverseContour([innerRB, inner[2], inner[3], subCubic(inner[0], 0, tTermI)]),
      line([cx + ai, stemEndIn], [cx + ai, barBottom]),
      line([cx + ai, barBottom], [o.barStartG, barBottom]),
      line([o.barStartG, barBottom], [o.barStartG, barTop]),
      line([o.barStartG, barTop], pStart),
    ];
    return { w, contours: [segs] };
  },
  L(o) {
    const C = o.cap;
    return {
      w: o.widthL,
      contours: [
        polygon([
          [0, 0],
          [o.stem, 0],
          [o.stem, C - o.bar],
          [o.widthL, C - o.bar],
          [o.widthL, C],
          [0, C],
        ]),
      ],
    };
  },
};

export function buildWordmark(overrides = {}, text = 'INNOVIGIL') {
  const o = { ...WORDMARK_CONSTRUCTION, ...overrides };
  const paths = [];
  let x = 0;
  let prev = null;
  const chars = [...text];
  chars.forEach((ch, i) => {
    const g = glyphs[ch](o);
    const [lsb, rsb] = o.sb[ch];
    if (i > 0) x += lsb + (o.kern[prev + ch] ?? 0);
    paths.push(toPath(...g.contours.map((c) => translateContour(c, x, o.overshoot))));
    x += g.w;
    if (i < chars.length - 1) x += rsb;
    prev = ch;
  });
  return {
    viewBox: { width: Number(fmt(x)), height: o.cap + 2 * o.overshoot },
    paths,
    capTop: o.overshoot,
    baseline: o.overshoot + o.cap,
    capHeight: o.cap,
    construction: o,
  };
}

/* ------------------------------------------------------------------ */
/* Public API                                                          */
/* ------------------------------------------------------------------ */

const emblem = buildEmblem();
const emblemSmall = buildEmblem(EMBLEM_SMALL_OVERRIDES);
const wordmark = buildWordmark();

export const EMBLEM_VIEWBOX = emblem.viewBox;
export const emblemParts = emblem.parts;
export const emblemLensPath = emblem.lensPath;

/** Favicon-only optical cut (see EMBLEM_SMALL_OVERRIDES). */
export const EMBLEM_SMALL_VIEWBOX = emblemSmall.viewBox;
export const emblemPartsSmall = emblemSmall.parts;

export const WORDMARK_VIEWBOX = wordmark.viewBox;
export const wordmarkPaths = wordmark.paths;
/** Cap top / baseline inside the wordmark viewBox (round glyphs overshoot both). */
export const WORDMARK_METRICS = { capTop: wordmark.capTop, baseline: wordmark.baseline, capHeight: wordmark.capHeight };
