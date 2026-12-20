import * as THREE from 'three';

/*
 * Indexed geodesic sphere for the orbs: the vertices and triangles of
 * THREE.IcosahedronGeometry(1, detail) welded with mergeVertices(), built
 * directly. The three.js route creates 20·(detail+1)² separate triangles and
 * then welds them by hashing every corner (~50 000 at detail 28), which took
 * 0.05–0.1 s on the main thread while the startup sequence was playing. Here
 * each face's triangular grid is generated once (the same subdivision as
 * PolyhedronGeometry) and only the vertices on the shared face edges are
 * looked up, so the cost follows the 10·(detail+1)²+2 unique vertices.
 *
 * Attributes: position and normal (both on the unit sphere). No uv: the orb
 * material has no texture.
 */

const T = (1 + Math.sqrt(5)) / 2;
// prettier-ignore
const BASE = [
  -1, T, 0, 1, T, 0, -1, -T, 0, 1, -T, 0,
  0, -1, T, 0, 1, T, 0, -1, -T, 0, 1, -T,
  T, 0, -1, T, 0, 1, -T, 0, -1, -T, 0, 1,
];
// prettier-ignore
const FACES = [
  0, 11, 5, 0, 5, 1, 0, 1, 7, 0, 7, 10, 0, 10, 11,
  1, 5, 9, 5, 11, 4, 11, 10, 2, 10, 7, 6, 7, 1, 8,
  3, 9, 4, 3, 4, 2, 3, 2, 6, 3, 6, 8, 3, 8, 9,
  4, 9, 5, 2, 4, 11, 6, 2, 10, 8, 6, 7, 9, 8, 1,
];

/** @param {number} detail subdivisions per icosahedron edge minus one, as for IcosahedronGeometry */
export function createOrbGeometry(detail) {
  const cols = Math.max(0, Math.floor(detail)) + 1;
  // 10·cols²+2 once the edges are shared; room for every grid vertex in case rounding keeps a pair apart.
  const capacity = (20 * (cols + 1) * (cols + 2)) / 2;
  const positions = new Float32Array(capacity * 3);
  const IndexArray = capacity > 65535 ? Uint32Array : Uint16Array;
  const index = new IndexArray(20 * cols * cols * 3);
  const shared = new Map(); // edge and corner vertices, by quantised position
  let count = 0;
  let written = 0;

  const add = (x, y, z, onEdge) => {
    const inv = 1 / Math.hypot(x, y, z);
    x *= inv;
    y *= inv;
    z *= inv;
    let key = '';
    if (onEdge) {
      key = `${Math.round(x * 1e5)},${Math.round(y * 1e5)},${Math.round(z * 1e5)}`;
      const known = shared.get(key);
      if (known !== undefined) return known;
    }
    const k = count * 3;
    positions[k] = x;
    positions[k + 1] = y;
    positions[k + 2] = z;
    if (onEdge) shared.set(key, count);
    count += 1;
    return count - 1;
  };

  // v[i][j]: row i from edge a–b (i = 0) to corner c (i = cols), as PolyhedronGeometry.subdivideFace.
  const grid = [];
  for (let f = 0; f < FACES.length; f += 3) {
    const a = FACES[f] * 3;
    const b = FACES[f + 1] * 3;
    const c = FACES[f + 2] * 3;
    for (let i = 0; i <= cols; i += 1) {
      const u = i / cols;
      const ax = BASE[a] + (BASE[c] - BASE[a]) * u;
      const ay = BASE[a + 1] + (BASE[c + 1] - BASE[a + 1]) * u;
      const az = BASE[a + 2] + (BASE[c + 2] - BASE[a + 2]) * u;
      const bx = BASE[b] + (BASE[c] - BASE[b]) * u;
      const by = BASE[b + 1] + (BASE[c + 1] - BASE[b + 1]) * u;
      const bz = BASE[b + 2] + (BASE[c + 2] - BASE[b + 2]) * u;
      const rows = cols - i;
      const row = grid[i] || (grid[i] = []);
      for (let j = 0; j <= rows; j += 1) {
        const w = rows === 0 ? 0 : j / rows;
        row[j] = add(ax + (bx - ax) * w, ay + (by - ay) * w, az + (bz - az) * w, i === 0 || j === 0 || j === rows);
      }
    }
    for (let i = 0; i < cols; i += 1) {
      for (let j = 0; j < 2 * (cols - i) - 1; j += 1) {
        const k = j >> 1;
        if (j % 2 === 0) {
          index[written] = grid[i][k + 1];
          index[written + 1] = grid[i + 1][k];
          index[written + 2] = grid[i][k];
        } else {
          index[written] = grid[i][k + 1];
          index[written + 1] = grid[i + 1][k + 1];
          index[written + 2] = grid[i + 1][k];
        }
        written += 3;
      }
    }
  }

  const geometry = new THREE.BufferGeometry();
  const used = positions.subarray(0, count * 3);
  geometry.setAttribute('position', new THREE.BufferAttribute(used, 3));
  // Unit sphere: the normal is the position.
  geometry.setAttribute('normal', new THREE.BufferAttribute(used.slice(), 3));
  geometry.setIndex(new THREE.BufferAttribute(index, 1));
  return geometry;
}
