import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { createOrbGeometry } from './orbGeometry.js';

/** The previous construction: IcosahedronGeometry without uv, welded. */
function reference(detail) {
  const ico = new THREE.IcosahedronGeometry(1, detail);
  ico.deleteAttribute('uv');
  return mergeVertices(ico, 1e-5);
}

const key = (p, i) => `${Math.round(p.getX(i) * 1e4)},${Math.round(p.getY(i) * 1e4)},${Math.round(p.getZ(i) * 1e4)}`;

/** Triangles as sorted corner keys plus the winding (outward normal sign). */
function triangles(geometry) {
  const p = geometry.attributes.position;
  const idx = geometry.index;
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  const out = new Set();
  for (let t = 0; t < idx.count; t += 3) {
    const [i, j, k] = [idx.getX(t), idx.getX(t + 1), idx.getX(t + 2)];
    a.fromBufferAttribute(p, i);
    b.fromBufferAttribute(p, j);
    c.fromBufferAttribute(p, k);
    const outward = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a)).dot(a) > 0;
    out.add(`${[key(p, i), key(p, j), key(p, k)].sort().join('|')}|${outward}`);
  }
  return out;
}

describe('createOrbGeometry', () => {
  // Detail 0 is left out: three.js gives that plain icosahedron flat (per-face) normals, so it never welds.
  // The orbs use 12, 18 and 28 (Orbs.jsx).
  it.each([1, 5, 12, 18, 28])('matches the welded IcosahedronGeometry at detail %i', (detail) => {
    const ours = createOrbGeometry(detail);
    const ref = reference(detail);
    const cols = detail + 1;
    expect(ours.attributes.position.count).toBe(10 * cols * cols + 2);
    expect(ours.attributes.position.count).toBe(ref.attributes.position.count);
    expect(ours.index.count).toBe(ref.index.count);
    expect(triangles(ours)).toEqual(triangles(ref));
  });

  it('keeps every vertex on the unit sphere with the normal equal to the position', () => {
    const g = createOrbGeometry(18);
    const p = g.attributes.position;
    const n = g.attributes.normal;
    for (let i = 0; i < p.count; i += 1) {
      expect(Math.hypot(p.getX(i), p.getY(i), p.getZ(i))).toBeCloseTo(1, 5);
      expect(n.getX(i)).toBe(p.getX(i));
      expect(n.getY(i)).toBe(p.getY(i));
      expect(n.getZ(i)).toBe(p.getZ(i));
    }
    expect(g.attributes.uv).toBeUndefined();
  });

  it('winds every triangle outward', () => {
    for (const t of triangles(createOrbGeometry(12))) expect(t.endsWith('|true')).toBe(true);
  });
});
