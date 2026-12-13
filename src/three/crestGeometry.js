import * as THREE from 'three';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { CREST_CONSTRUCTION, CREST_ORIGIN, CREST_VIEWBOX, crestParts } from '../brand/crest.js';
import { BRAND_COLORS as C } from '../brand/palette.js';

/*
 * The InnoVigil crest (src/brand/crest.js) as a shallow relief for the WebGL
 * stage, like a struck and enamelled badge. Every part is extruded from the
 * same path data as the SVG logo, so seen straight on the 3D crest has exactly
 * the flat logo's silhouette.
 *
 * Units are crest viewBox units (410 x 392), x right, y up, z toward the
 * viewer, centred on the viewBox. The gold border's face is z = 0.
 *
 *   orbitBack        blue enamel back face of the ring, behind the shield
 *   shieldBorder     polished gold band
 *   facetLeft/Right  blue enamel, recessed inside the border and angled into a
 *                    central ridge on the shield's axis
 *   letterI          brushed silver
 *   letterV          polished gold, with the flag over the I
 *   camera*          brushed white metal bracket, body, hood and lens bezel;
 *                    the dark glass lens is set into the bezel and carries the
 *                    logo's lighter iris ring and white glint
 *   orbitEdge/Front  the gold ring and its navy edge, tilted: the near side
 *                    (bottom) stands in front of the shield, both ends recede
 *                    toward it, so the ring reads as an orbit when the crest turns
 *   orbitGap         never drawn: a depth-only volume that cuts the shield where
 *                    the logo has its thin gap between the ring and the shield
 *
 * Colours: 2-stop linear gradients from the logo palette (src/brand/palette.js)
 * baked into vertex colours. Two stops interpolate exactly across a triangle;
 * each gradient is normalised to its part's own extent, so nothing is clamped.
 */

const { width: W, height: H } = CREST_VIEWBOX;
const CX = W / 2;
const CY = H / 2;

/** Original-artwork x (CREST_CONSTRUCTION pixels) to centred crest units. */
const artX = (x) => x - CREST_ORIGIN.x - CX;

/** Parses closed absolute M / L / C / Z path data (viewBox space, y down) into THREE.Shapes (centred, y up). */
export function pathToShapes(d) {
  const tokens = d.match(/[MLCZ]|-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/gi) ?? [];
  const path = new THREE.ShapePath();
  let i = 0;
  const pt = () => {
    const x = Number(tokens[i++]) - CX;
    const y = CY - Number(tokens[i++]);
    return [x, y];
  };
  while (i < tokens.length) {
    const cmd = tokens[i++];
    if (cmd === 'M') path.moveTo(...pt());
    else if (cmd === 'L') path.lineTo(...pt());
    else if (cmd === 'C') {
      const [x1, y1] = pt();
      const [x2, y2] = pt();
      const [x, y] = pt();
      path.bezierCurveTo(x1, y1, x2, y2, x, y);
    } else if (cmd !== 'Z' && cmd !== 'z') throw new Error(`crestGeometry: unsupported path token "${cmd}"`);
  }
  // Solids wind clockwise on screen and holes anticlockwise (crest.js), so the
  // non-zero rule separates them; three.js normalises the winding per shape.
  return path.toShapes();
}

/* ------------------------------------------------------------------ */
/* Paints                                                              */
/* ------------------------------------------------------------------ */

/** dir: gradient direction in viewBox space (y down), from `from` to `to`. */
const gradient = (from, to, dir) => ({ from, to, dir });

const PAINT = {
  gold: gradient(C.goldLight, C.goldDeep, [0.4, 1]), // champagne at the top edges, deep gold toward the tip
  ringGold: gradient(C.goldDeep, C.goldLight, [1.4, -1]), // deep at the lower-left belly, light toward the upper-right tip
  silver: gradient(C.silverLight, C.silverDeep, [0.12, 1]),
  hood: gradient('#FFFFFF', '#C8CDD4', [0, 1]),
  body: gradient('#F4F5F7', C.silverDeep, [0, 1]),
  shade: gradient(C.silverMid, C.silverDeep, [0, 1]),
  facetLeft: gradient(C.facetLeftLight, C.facetLeftDeep, [0.6, 1]),
  facetRight: gradient(C.facetRightDeep, C.facetRightLight, [0.3, 1]),
  ringNavy: C.ringNavy,
  ringBlue: C.ringBlue,
  lens: C.lens,
  iris: C.iris,
  glint: '#FFFFFF',
};

/**
 * Bakes a paint into a vertex colour attribute. Colours are interpolated in
 * the linear working space, as the GPU does between vertices.
 */
function paintVertices(geometry, paint) {
  const pos = geometry.attributes.position.array;
  const count = pos.length / 3;
  const colours = new Float32Array(count * 3);
  if (typeof paint === 'string') {
    const c = new THREE.Color(paint);
    for (let i = 0; i < count; i += 1) {
      colours[i * 3] = c.r;
      colours[i * 3 + 1] = c.g;
      colours[i * 3 + 2] = c.b;
    }
  } else {
    const [dx, dy] = paint.dir;
    const t = new Float32Array(count);
    let min = Infinity;
    let max = -Infinity;
    for (let i = 0; i < count; i += 1) {
      // y is up here, the direction is given y down.
      const v = pos[i * 3] * dx - pos[i * 3 + 1] * dy;
      t[i] = v;
      if (v < min) min = v;
      if (v > max) max = v;
    }
    const a = new THREE.Color(paint.from);
    const b = new THREE.Color(paint.to);
    const span = max - min || 1;
    for (let i = 0; i < count; i += 1) {
      const u = (t[i] - min) / span;
      colours[i * 3] = a.r + (b.r - a.r) * u;
      colours[i * 3 + 1] = a.g + (b.g - a.g) * u;
      colours[i * 3 + 2] = a.b + (b.b - a.b) * u;
    }
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colours, 3));
}

/* ------------------------------------------------------------------ */
/* Relief                                                              */
/* ------------------------------------------------------------------ */

/** z = a x + b y + z + c (positions and normals; normals are recomputed afterwards anyway). */
function shear(geometry, a, b, c) {
  geometry.applyMatrix4(new THREE.Matrix4().set(1, 0, 0, 0, 0, 1, 0, 0, a, b, 1, c, 0, 0, 0, 1));
}

// Facets fall away from the shield's axis toward the border: a central ridge.
const RIDGE_SLOPE = 0.035;
const AXIS_X = artX(CREST_CONSTRUCTION.shield.axis);

// Ring tilt: the gold face's z at two artwork heights (near side at the bottom).
const RING_TILT = { y: [300, 460], z: [-1, 16] };
const ringSlope = (RING_TILT.z[1] - RING_TILT.z[0]) / (RING_TILT.y[1] - RING_TILT.y[0]); // dz per artwork px downward

/** dz of the tilted ring plane at centred y (y up). */
export function ringLift(y) {
  const yArt = CY - y + CREST_ORIGIN.y;
  return RING_TILT.z[0] + ringSlope * (yArt - RING_TILT.y[0]);
}

/**
 * Part specs, back to front (CREST_LAYERS order). front/back: z of the front
 * and back faces; bevel: [thickness, size, segments] (inset, so the walls stay
 * on the logo outline); flat: a single face at `front`; curves: points per
 * curve segment (kept low: the whole crest builds in a few milliseconds).
 */
export const CREST_RELIEF = [
  { part: 'orbitBack', material: 'enamel', paint: PAINT.ringBlue, front: -11.5, back: -15, bevel: [1, 1.2, 2], curves: 6, order: 1 },
  { part: 'orbitGap', material: 'occluder', front: 0.4, back: -16.5, curves: 8, order: 2 },
  { part: 'shieldBorder', material: 'gold', paint: PAINT.gold, front: 0, back: -10.8, bevel: [2.4, 2.6, 3], curves: 12 },
  { part: 'facetLeft', material: 'enamel', paint: PAINT.facetLeft, front: -2.2, back: -10.4, curves: 12, ridge: 1 },
  { part: 'facetRight', material: 'enamel', paint: PAINT.facetRight, front: -2.2, back: -10.4, curves: 12, ridge: -1 },
  { part: 'letterI', material: 'silver', paint: PAINT.silver, front: 6, back: -10, bevel: [2.2, 2.4, 3], curves: 4 },
  { part: 'letterV', material: 'gold', paint: PAINT.gold, front: 6, back: -10, bevel: [2.2, 2.4, 3], curves: 8 },
  { part: 'cameraMount', material: 'camera', paint: PAINT.shade, front: 3, back: -9, bevel: [1.2, 1.2, 2], curves: 4 },
  { part: 'cameraArm', material: 'camera', paint: PAINT.shade, front: 3.5, back: -9, bevel: [1.2, 1.2, 2], curves: 4 },
  { part: 'cameraBody', material: 'camera', paint: PAINT.body, front: 6.5, back: -9, bevel: [2, 2, 2], curves: 5 },
  { part: 'cameraHood', material: 'camera', paint: PAINT.hood, front: 9, back: -9, bevel: [2, 2.2, 2], curves: 5 },
  // The bezel is cut where the lens sits, so the glass is set into it.
  { part: 'cameraLensRing', material: 'camera', paint: PAINT.hood, front: 11.5, back: -9, bevel: [1.8, 2, 2], curves: 6, hole: 'cameraLens' },
  { part: 'cameraLens', material: 'glass', paint: PAINT.lens, front: 10, back: -2, bevel: [1.2, 2, 2], curves: 10 },
  { part: 'cameraIris', material: 'iris', paint: PAINT.iris, front: 10.06, flat: true, curves: 12 },
  { part: 'cameraGlint', material: 'glint', paint: PAINT.glint, front: 10.12, flat: true, curves: 8 },
  { part: 'orbitEdge', material: 'enamel', paint: PAINT.ringNavy, front: -0.8, back: -7.6, bevel: [1.6, 1.8, 2], curves: 7, tilt: true },
  { part: 'orbitFront', material: 'gold', paint: PAINT.ringGold, front: 0, back: -8, bevel: [2, 2.4, 3], curves: 8, tilt: true },
];

function buildPart(spec) {
  const shapes = pathToShapes(crestParts[spec.part]);
  if (spec.hole) {
    for (const hole of pathToShapes(crestParts[spec.hole])) {
      const path = new THREE.Path();
      path.curves = hole.curves;
      shapes[0].holes.push(path);
    }
  }

  let geometry;
  if (spec.flat) {
    geometry = new THREE.ShapeGeometry(shapes, spec.curves);
    geometry.translate(0, 0, spec.front);
  } else {
    const [bt, bs, segments] = spec.bevel ?? [0, 0, 1];
    geometry = new THREE.ExtrudeGeometry(shapes, {
      depth: spec.front - spec.back - 2 * bt,
      steps: 1,
      curveSegments: spec.curves,
      bevelEnabled: bt > 0,
      bevelThickness: bt,
      bevelSize: bs,
      bevelOffset: -bs,
      bevelSegments: segments,
    });
    geometry.translate(0, 0, spec.back + bt);
  }
  if (spec.material !== 'occluder') paintVertices(geometry, spec.paint);

  if (spec.ridge) shear(geometry, spec.ridge * RIDGE_SLOPE, 0, -spec.ridge * RIDGE_SLOPE * AXIS_X);
  if (spec.tilt) shear(geometry, 0, -ringSlope, ringLift(0));

  if (spec.material === 'occluder') {
    geometry.deleteAttribute('normal');
    geometry.deleteAttribute('uv');
    return geometry;
  }
  // Smooth across the bevel steps, crisp at real corners.
  return toCreasedNormals(geometry, 0.6);
}

/**
 * Builds the parts one at a time, in paint order, so the stage can spread the
 * work over idle time (the whole crest is a few tens of milliseconds on a
 * cold start, which would otherwise land on the startup animation).
 * Yields { part, material, geometry, renderOrder }.
 */
export function* crestReliefParts() {
  let index = 0;
  for (const spec of CREST_RELIEF) {
    index += 1;
    if (!crestParts[spec.part]) continue;
    yield { part: spec.part, material: spec.material, geometry: buildPart(spec), renderOrder: spec.order ?? 2 + index };
  }
}

/** Crest size in crest units (the same as CREST_VIEWBOX) and the z range of the drawn parts. */
export function reliefExtent(parts) {
  const box = new THREE.Box3();
  for (const { geometry, material } of parts) {
    if (material === 'occluder') continue;
    if (!geometry.boundingBox) geometry.computeBoundingBox();
    box.union(geometry.boundingBox);
  }
  return { width: W, height: H, depth: { min: box.min.z, max: box.max.z }, bounds: box };
}

/** Builds every part at once (tests, tooling). */
export function buildCrestRelief() {
  const parts = [...crestReliefParts()];
  return { parts, ...reliefExtent(parts) };
}
