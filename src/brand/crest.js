/*
 * InnoVigil crest: the client's original emblem (references/logo.jpeg) redrawn
 * as clean vector geometry. Shield with a gold border and two blue facets, a
 * white box CCTV camera on an L bracket, the silver I and gold V monogram with
 * its flag, and the gold orbital ring with its navy and blue edges.
 *
 * Units: 1 unit = 1 px of the original 1280 x 640 artwork. The construction
 * constants below are in original-artwork coordinates so the drawing can be
 * overlaid on the original for checking (.research/brand2/overlay.mjs).
 * CREST_ORIGIN is where the viewBox origin sits on the original artwork; every
 * exported path is translated by -CREST_ORIGIN, so the viewBox starts at 0 0.
 *
 * Paths: closed, absolute M / L / C / Z only, y down. Solid shapes wind
 * clockwise on screen (positive shoelace area); holes wind anticlockwise.
 * No shape self-intersects, so the paths can be extruded with three.js
 * (SVGLoader.createShapes or ShapePath.toShapes).
 *
 * Layers (back to front) and colour roles are listed in CREST_LAYERS; the
 * colours per variant live in src/brand/palette.js. Construction notes are in
 * docs/BRAND.md.
 */
import {
  add,
  contourBounds,
  ellipseContour,
  line,
  mul,
  offsetContour,
  polygon,
  reverseContour,
  roundedPolygon,
  signedArea,
  smoothCurve,
  toPath,
  translateContour,
} from './path.js';

/* ------------------------------------------------------------------ */
/* Construction (original-artwork pixels)                              */
/* ------------------------------------------------------------------ */

export const CREST_CONSTRUCTION = {
  shield: {
    axis: 254, // vertical axis of symmetry
    // Right half as two cubic segments, x relative to the axis. The left half mirrors it.
    // Top edge: concave curve from the peak down to the corner (a parabola).
    top: [[0, 118.5], [58, 148.7], [116, 170.8], [174, 184.9]],
    // Side: bows out slightly, then runs into the tip at about 27 degrees.
    side: [[174, 184.9], [169, 267.7], [185.8, 412.9], [0, 508]],
    border: 16, // gold border band, measured perpendicular to the edge
  },
  monogram: {
    cap: 276.3, // V cap line
    base: 394.3, // shared baseline of I and V
    v: { centre: 288.6, slope: 0.5, arm: 41, foot: 18.2 }, // slope = dx/dy of the arms, foot = half the flat bottom
    i: { left: 173, right: 213.5, top: 277.7, topSlope: 0.37 }, // top cut parallel to the flag's underside
    flag: { top: 235.3, beak: 147, beakJoin: 260, gap: 6, fillet: 10 },
  },
  camera: {
    origin: [247, 173.5], // top-back corner of the hood
    angle: 12.98, // camera axis tilt below horizontal, degrees
    // Hood (sun shield) in the camera frame [along, across]: its lower edge drops toward
    // the lens (perspective), the front lip is shallower where it overhangs the lens.
    hood: { points: [[0, 0], [129.5, 0], [129.5, 22.5], [100, 30.5], [0, 23]], radius: [8, 2.5, 2, 0, 6] },
    // Body: wedge under the hood, seen from below; its front is hidden by the lens ring.
    body: { points: [[4, 25], [100, 32.5], [100, 50], [88, 57.5], [12, 39.5]], radius: [6, 0, 0, 3, 7] },
    lensRing: { centre: [341.5, 230], width: 44, height: 47, radius: 12, rotate: -8 },
    lens: { centre: [343, 229.8], rx: 15, ry: 18, rotate: -8 },
    iris: { centre: [343.6, 230.6], r: 10.2, pupil: 5.8 }, // lighter glass ring inside the lens
    glint: { centre: [338.2, 221.4], r: 3.4 },
    mount: { x: 233, y: 238.5, width: 16, height: 30, radius: 2.5 },
    arm: { x0: 251, x1: 292, top: 248.5, bottom: 261.5, post: 276, seam: 2 },
  },
  ring: {
    // Gold band (front face). Nodes are hand-placed on the original's edges.
    tail: [91.5, 316.5], // left tip, on the shield's outer edge (the ring passes behind the shield here)
    tip: [443.5, 297], // right tip
    outer: [[64, 359], [47.5, 404], [53, 435], [130, 459.5], [250, 435.5], [350, 392.5], [413, 360.5], [438, 327]],
    edgeAt: 2, // index of the outer node where the navy edge ends ([53, 435])
    inner: [[435.5, 320], [417.5, 344], [398.5, 360], [350, 385.5], [250, 419.5], [150, 434.5], [108, 429.5], [78, 412], [73.5, 388], [82.5, 352]],
    gapAt: 6, // index of the inner node where the knock-out gap starts ([108, 429.5])
    // Navy edge on the outer left (the band's other face).
    edge: [[68.5, 336], [45.5, 368], [36.5, 400], [40, 422], [45.5, 431.5]],
    edgeEndDir: [0.95, 0.31], // meets the gold edge at a clear angle, so the tip never crosses it
    // Upper boundary of the gap between the gold band and the shield (the white line in the original),
    // continuing as the outer edge of the blue band on the right.
    gap: [[150, 428.5], [250, 414.5], [350, 381.5], [388, 362], [410, 345.5], [429, 324.5], [437.5, 305], [438.5, 293], [433.5, 277], [421, 266]],
    gapEndAt: 7, // index of the gap node level with the gold tip ([438.5, 293])
    blueFrom: 3, // index of the gap node where the blue band starts ([388, 362], hidden behind the shield)
    // Inner edge of the blue band (the ring's back face, seen where it turns behind the shield).
    blue: [[427.5, 281], [429.5, 293], [427, 306], [420.5, 320], [409.5, 334], [398.5, 346]],
  },
};

const K = CREST_CONSTRUCTION;

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

/** Ensure a contour winds clockwise on screen (positive area). */
const clockwise = (segs) => (signedArea(segs) < 0 ? reverseContour(segs) : segs);

const mirrorX = (axis) => (p) => [2 * axis - p[0], p[1]];
const rel = (axis) => (p) => [axis + p[0], p[1]];

/* ------------------------------------------------------------------ */
/* Shield                                                              */
/* ------------------------------------------------------------------ */

function buildShield(o = K.shield) {
  const toAbs = rel(o.axis);
  const top = o.top.map(toAbs);
  const side = o.side.map(toAbs);
  const mirror = mirrorX(o.axis);
  // Clockwise: peak -> right corner -> tip -> left corner -> peak.
  const outer = [
    top,
    side,
    [...side].reverse().map(mirror),
    [...top].reverse().map(mirror),
  ];
  const inner = offsetContour(outer, o.border);
  // Facets: the inner panel split on the axis, from the inner peak to the inner tip.
  const innerPeak = inner[0][0];
  const innerTip = inner[1][3];
  const facetRight = [inner[0], inner[1], line(innerTip, innerPeak)];
  const facetLeft = [inner[2], inner[3], line(innerPeak, innerTip)];
  return { outer, inner, facetLeft, facetRight };
}

/* ------------------------------------------------------------------ */
/* Monogram: silver I, gold V with its flag                            */
/* ------------------------------------------------------------------ */

function buildMonogram(o = K.monogram) {
  const { cap, base } = o;
  const { centre: cx, slope: k, arm, foot } = o.v;
  const H = base - cap;
  const outerHalf = foot + k * H; // outer half-width at the cap line
  const innerHalf = outerHalf - arm; // inner half-width at the cap line
  const crotch = cap + innerHalf / k;

  const I = polygon([
    [o.i.left, o.i.top],
    [o.i.right, o.i.top + o.i.topSlope * (o.i.right - o.i.left)],
    [o.i.right, base],
    [o.i.left, base],
  ]);

  // Flag underside: parallel to the I's top, `gap` above it.
  const under = (x) => o.i.top - o.flag.gap + o.i.topSlope * (x - o.i.left);
  // Where the V's outer left edge (x = cx - foot - k (base - y)) meets the underside.
  const jy = (under(0) + o.i.topSlope * (cx - foot - k * base)) / (1 - o.i.topSlope * k);
  const jx = cx - foot - k * (base - jy);
  const f = o.flag;
  const r = f.fillet;
  const right = o.i.right;
  const kappa = 0.5523 * r;
  const V = [
    line([f.beak, f.top], [right, f.top]),
    line([right, f.top], [right, cap - r]),
    // concave fillet into the top of the left arm
    [[right, cap - r], [right, cap - r + kappa], [right + r - kappa, cap], [right + r, cap]],
    line([right + r, cap], [cx - innerHalf, cap]),
    line([cx - innerHalf, cap], [cx, crotch]),
    line([cx, crotch], [cx + innerHalf, cap]),
    line([cx + innerHalf, cap], [cx + outerHalf, cap]),
    line([cx + outerHalf, cap], [cx + foot, base]),
    line([cx + foot, base], [cx - foot, base]),
    line([cx - foot, base], [jx, jy]),
    line([jx, jy], [o.i.left, under(o.i.left)]),
    line([o.i.left, under(o.i.left)], [o.i.left, f.beakJoin]),
    // concave beak curve up to the sharp tip of the flag
    [[o.i.left, f.beakJoin], [o.i.left, f.beakJoin - 14], [f.beak + 14, f.top + 4.2], [f.beak, f.top]],
  ];
  return { I, V };
}

/* ------------------------------------------------------------------ */
/* Camera                                                              */
/* ------------------------------------------------------------------ */

function rotatedRect([cx, cy], w, h, radius, deg) {
  const a = (deg * Math.PI) / 180;
  const c = Math.cos(a);
  const s = Math.sin(a);
  const pts = [
    [-w / 2, -h / 2],
    [w / 2, -h / 2],
    [w / 2, h / 2],
    [-w / 2, h / 2],
  ].map(([x, y]) => [cx + x * c - y * s, cy + x * s + y * c]);
  return roundedPolygon(pts, radius);
}

function buildCamera(o = K.camera) {
  const a = (o.angle * Math.PI) / 180;
  const u = [Math.cos(a), Math.sin(a)];
  const v = [-Math.sin(a), Math.cos(a)];
  const local = ([s, n]) => add(o.origin, add(mul(u, s), mul(v, n)));
  const hood = roundedPolygon(o.hood.points.map(local), o.hood.radius);
  const body = roundedPolygon(o.body.points.map(local), o.body.radius);
  const ring = rotatedRect(o.lensRing.centre, o.lensRing.width, o.lensRing.height, o.lensRing.radius, o.lensRing.rotate);
  const lens = ellipseContour({ cx: o.lens.centre[0], cy: o.lens.centre[1], rx: o.lens.rx, ry: o.lens.ry, rot: o.lens.rotate });
  const circle = ([cx, cy], r) => ellipseContour({ cx, cy, rx: r, ry: r, rot: 0 });
  const glint = circle(o.glint.centre, o.glint.r);
  const iris = o.iris ? { outer: circle(o.iris.centre, o.iris.r), pupil: circle(o.iris.centre, o.iris.pupil) } : null;
  const m = o.mount;
  const mount = m
    ? roundedPolygon(
        [
          [m.x, m.y],
          [m.x + m.width, m.y],
          [m.x + m.width, m.y + m.height],
          [m.x, m.y + m.height],
        ],
        m.radius,
      )
    : null;
  // L bracket: arm from the wall plate, post up to the body (top cut parallel to the body, with a seam).
  const A = o.arm;
  let arm = null;
  if (A) {
    const bodyBack = local(o.body.points[4]);
    const bodyFront = local(o.body.points[3]);
    const slope = (bodyFront[1] - bodyBack[1]) / (bodyFront[0] - bodyBack[0]);
    const seamY = (x) => bodyBack[1] + slope * (x - bodyBack[0]) + A.seam / Math.cos(Math.atan(slope));
    arm = roundedPolygon(
      [
        [A.x0, A.top],
        [A.post, A.top],
        [A.post, seamY(A.post)],
        [A.x1, seamY(A.x1)],
        [A.x1, A.bottom],
        [A.x0, A.bottom],
      ],
      [1.5, 2, 1, 1, 2, 1.5],
    );
  }
  return { hood, body, ring, lens, iris, glint, mount, arm };
}

/* ------------------------------------------------------------------ */
/* Orbital ring                                                        */
/* ------------------------------------------------------------------ */

function buildRing(o = K.ring) {
  // Gold band: outer edge from the left tail round the bottom to the right tip,
  // inner edge back again. Both edges meet in sharp tips.
  const outerNodes = [o.tail, ...o.outer, o.tip];
  const innerNodes = [o.tip, ...o.inner, o.tail];
  const outer = smoothCurve(outerNodes);
  const inner = smoothCurve(innerNodes);
  const front = clockwise([...outer, ...inner]);

  // Navy edge: from the tail along the far left to the node where it rejoins the gold band.
  let edge = null;
  if (o.edge) {
    const edgeEnd = o.outer[o.edgeAt];
    // Arrive slightly flatter than the gold edge so the navy stays outside it up to the tip.
    const edgeOuter = smoothCurve([o.tail, ...o.edge, edgeEnd], { endDir: o.edgeEndDir });
    const sharedEdge = outer.slice(0, o.edgeAt + 1); // tail .. edgeEnd along the gold band
    edge = clockwise([...edgeOuter, ...reverseContour(sharedEdge)]);
  }

  // Gap between the gold band and the shield (knock-out): gold inner edge from the
  // tip to the gap start node, then the gap's upper boundary back to the tip level.
  const gapStart = o.inner[o.gapAt];
  const gapNodes = [gapStart, ...o.gap];
  const gapCurve = smoothCurve(gapNodes);
  const innerToGapStart = inner.slice(0, o.gapAt + 1); // tip .. gapStart
  const gapEnd = gapNodes[o.gapEndAt + 1];
  const gap = clockwise([...innerToGapStart, ...gapCurve.slice(0, o.gapEndAt + 1), line(gapEnd, o.tip)]);

  // Blue band (back face): between the gap curve and its own inner edge, from a
  // hidden start behind the shield up to the tip at the shield's upper right.
  let back = null;
  if (o.blue) {
    const blueStart = gapNodes[o.blueFrom + 1];
    const blueOuter = gapCurve.slice(o.blueFrom + 1); // blueStart .. top tip
    const topTip = gapNodes[gapNodes.length - 1];
    const blueInner = smoothCurve([topTip, ...o.blue, blueStart]);
    back = clockwise([...blueOuter, ...blueInner]);
  }

  return { front, edge, gap, back };
}

/* ------------------------------------------------------------------ */
/* Small master (32 px and below)                                      */
/* ------------------------------------------------------------------ */

/**
 * Optical cut for favicons and sizes up to 32 px: border 26 instead of 16,
 * heavier I and V with wider gaps, the camera reduced to hood, body and lens
 * (no bracket), and the ring as one wider gold crescent (no navy edge and no
 * blue back face, which would be under a pixel wide). Same coordinate system.
 */
export const CREST_SMALL_CONSTRUCTION = {
  ...K,
  shield: { ...K.shield, border: 26 },
  monogram: {
    cap: 276.3,
    base: 394.3,
    v: { centre: 290, slope: 0.5, arm: 52, foot: 21 },
    i: { left: 158, right: 206, top: 273, topSlope: 0.37 },
    flag: { top: 230, beak: 136, beakJoin: 254, gap: 13, fillet: 8 },
  },
  camera: {
    ...K.camera,
    hood: { points: [[0, -2], [131, -2], [131, 24], [100, 33], [0, 26]], radius: [9, 3, 2, 0, 7] },
    body: { points: [[6, 30], [98, 38], [98, 52], [88, 60], [14, 44]], radius: [6, 0, 0, 3, 8] },
    lensRing: { centre: [341.5, 230], width: 48, height: 50, radius: 15, rotate: -8 },
    lens: { centre: [343, 230.5], rx: 14, ry: 16.5, rotate: -8 },
    iris: null,
    glint: { centre: [338, 222.5], r: 4.2 },
    // No wall plate or bracket: under 32 px they merge with the flag of the V.
    mount: null,
    arm: null,
  },
  ring: {
    ...K.ring,
    // The outer edge takes the navy edge's line on the left, so the crescent is wider.
    outer: [[68.5, 336], [45.5, 368], [36.5, 400], [42.5, 424], [56, 440], [130, 462], [250, 438], [350, 395], [413, 362.5], [439, 328]],
    tip: [445, 296],
    gap: [[150, 421], [250, 407.5], [350, 375], [388, 356], [410, 340], [429, 320], [437.5, 303], [439, 293]],
    gapEndAt: 7,
    edge: null,
    blue: null,
  },
};

/* ------------------------------------------------------------------ */
/* Assembly                                                            */
/* ------------------------------------------------------------------ */

function buildCrest(K0) {
  const shield = buildShield(K0.shield);
  const mono = buildMonogram(K0.monogram);
  const cam = buildCamera(K0.camera);
  const ring = buildRing(K0.ring);
  const out = {
    shieldOuter: clockwise(shield.outer),
    shieldInner: clockwise(shield.inner),
    facetLeft: clockwise(shield.facetLeft),
    facetRight: clockwise(shield.facetRight),
    letterI: clockwise(mono.I),
    letterV: clockwise(mono.V),
    cameraMount: cam.mount && clockwise(cam.mount),
    cameraArm: cam.arm && clockwise(cam.arm),
    cameraBody: clockwise(cam.body),
    cameraHood: clockwise(cam.hood),
    cameraLensRing: clockwise(cam.ring),
    cameraLens: clockwise(cam.lens),
    cameraGlint: clockwise(cam.glint),
    orbitBack: ring.back,
    orbitEdge: ring.edge,
    orbitFront: ring.front,
    orbitGap: ring.gap,
  };
  for (const k of Object.keys(out)) if (!out[k]) delete out[k];
  return { contours: out, iris: cam.iris };
}

const full = buildCrest(K);
const small = buildCrest(CREST_SMALL_CONSTRUCTION);

// viewBox: bounds of the full master, rounded out to whole units with a 1-unit margin.
const B = contourBounds(...Object.values(full.contours));
export const CREST_ORIGIN = { x: Math.floor(B.x) - 1, y: Math.floor(B.y) - 1 };
export const CREST_VIEWBOX = {
  x: 0,
  y: 0,
  width: Math.ceil(B.x + B.width) + 1 - CREST_ORIGIN.x,
  height: Math.ceil(B.y + B.height) + 1 - CREST_ORIGIN.y,
};
/** The small master shares the full master's coordinate system. */
export const CREST_SMALL_VIEWBOX = CREST_VIEWBOX;

const place = (segs) => translateContour(segs, -CREST_ORIGIN.x, -CREST_ORIGIN.y);

function partsOf({ contours, iris }) {
  const placed = Object.fromEntries(Object.entries(contours).map(([k, segs]) => [k, place(segs)]));
  const parts = Object.fromEntries(Object.entries(placed).map(([k, segs]) => [k, toPath(segs)]));
  // Gold band: the outer contour with the inner panel as an anticlockwise hole.
  parts.shieldBorder = toPath(placed.shieldOuter, reverseContour(placed.shieldInner));
  // Lighter ring inside the lens: outer circle with the pupil as an anticlockwise hole.
  if (iris) parts.cameraIris = toPath(place(clockwise(iris.outer)), reverseContour(place(clockwise(iris.pupil))));
  return { placed, parts };
}

const fullParts = partsOf(full);
const smallParts = partsOf(small);

/** Contours (segment arrays) in viewBox space, for tests and tooling. */
export const crestContours = fullParts.placed;
export const crestContoursSmall = smallParts.placed;

/** Path data per part, viewBox space. See CREST_LAYERS for colour and order. */
export const crestParts = fullParts.parts;
/** Small master (32 px and below): same keys minus cameraMount, cameraArm, cameraIris, orbitEdge and orbitBack. */
export const crestPartsSmall = smallParts.parts;

/**
 * Paint order (back to front) with each part's colour role (see palette.js).
 * `knockout` layers are clipped by orbitGap, the thin gap between the ring and
 * the shield (the white line in the original), so the ring reads in front.
 * orbitGap itself is never painted. In SVG the gold border is painted as the
 * whole shieldOuter with the panel on top (no hairline seams); shieldBorder is
 * the same band as a shape with a hole, for extrusion.
 */
export const CREST_LAYERS = [
  { part: 'orbitBack', role: 'ringBlue', z: 0, note: 'blue back face of the ring; both tips end inside the shield outline, so it reads as passing behind' },
  { part: 'shieldBorder', role: 'gold', z: 1, knockout: true, note: 'drawn as shieldOuter in gold, then the panel on top' },
  { part: 'facetLeft', role: 'facetLeft', z: 2, knockout: true },
  { part: 'facetRight', role: 'facetRight', z: 2, knockout: true },
  { part: 'letterI', role: 'silver', z: 3 },
  { part: 'letterV', role: 'gold', z: 3, note: 'includes the flag over the I' },
  { part: 'cameraMount', role: 'cameraShade', z: 3 },
  { part: 'cameraArm', role: 'cameraShade', z: 3 },
  { part: 'cameraBody', role: 'cameraBody', z: 4 },
  { part: 'cameraHood', role: 'cameraHood', z: 5 },
  { part: 'cameraLensRing', role: 'cameraHood', z: 6 },
  { part: 'cameraLens', role: 'lens', z: 7 },
  { part: 'cameraIris', role: 'iris', z: 8 },
  { part: 'cameraGlint', role: 'glint', z: 9 },
  { part: 'orbitEdge', role: 'ringNavy', z: 10 },
  { part: 'orbitFront', role: 'ringGold', z: 10 },
];
