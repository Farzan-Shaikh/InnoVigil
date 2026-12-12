import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { createOrbMaterial } from './orbMaterial.js';
import { getPreset, ORB_COUNT_DESKTOP, ORB_COUNT_MOBILE } from './orbPresets.js';
import { signals } from './stageSignals.js';

/** Visible size of the z-plane at `depth` for a perspective camera at z = cameraZ. */
function planeAt(camera, depth) {
  const dist = camera.position.z - depth;
  const h = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * dist;
  return { w: h * camera.aspect, h };
}

const damp = THREE.MathUtils.damp;
const baseAmp = (i) => 0.17 + (i % 3) * 0.03;

/**
 * Procedural metallic orbs. One shared geometry, one material per orb (for its
 * own noise seed). Each orb eases toward the layout of the section at the
 * viewport centre, floats on slow Lissajous paths, leans away from the pointer
 * (desktop) and swells slightly with scroll velocity.
 */
export default function Orbs({ isMobile, tier, reduced }) {
  const count = isMobile ? ORB_COUNT_MOBILE : ORB_COUNT_DESKTOP;
  // Subdivision per tier. Normals are rebuilt in the vertex shader from the
  // displacement field, so silhouettes stay smooth at moderate detail.
  const detail = tier === 'high' ? 28 : tier === 'mid' ? 18 : 12;
  const camera = useThree((s) => s.camera);

  const geometry = useMemo(() => {
    // IcosahedronGeometry is non-indexed (each vertex repeated by ~6 faces).
    // Welding shared vertices cuts the vertex-shader work (six noise samples
    // per vertex) by roughly six times. UVs are dropped: the material has no map.
    const ico = new THREE.IcosahedronGeometry(1, detail);
    ico.deleteAttribute('uv');
    const welded = mergeVertices(ico, 1e-5);
    ico.dispose();
    return welded;
  }, [detail]);
  const orbs = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        const material = createOrbMaterial({
          seed: i * 7.31 + 1.7,
          amp: baseAmp(i),
          freq: 0.38 + (i % 2) * 0.12,
          roughness: 0.38 + (i % 3) * 0.05,
          color: i === 0 ? '#232323' : '#262625',
        });
        material.userData.uniforms.uPull.value.set(Math.sin(i * 2.1), Math.cos(i * 1.3), 0.4).normalize();
        return {
          material,
          phase: i * 1.618,
          speed: 0.6 + (i % 4) * 0.12,
          // live state (world units), initialised on first frame
          state: { x: 0, y: 0, z: -6, s: 0, ready: false },
        };
      }),
    [count],
  );

  useEffect(
    () => () => {
      geometry.dispose();
      for (const o of orbs) o.material.dispose();
    },
    [geometry, orbs],
  );

  const meshes = useRef([]);
  const pointer = useRef({ x: 0, y: 0 });
  const swell = useRef(0);
  const appear = useRef(0);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 1 / 20);
    const t = state.clock.elapsedTime;
    const preset = getPreset(signals.orbPreset, isMobile);

    // Pointer parallax (desktop only), eased.
    const px = signals.pointer.active && !isMobile ? signals.pointer.x : 0;
    const py = signals.pointer.active && !isMobile ? signals.pointer.y : 0;
    pointer.current.x = damp(pointer.current.x, px, 2.2, dt);
    pointer.current.y = damp(pointer.current.y, py, 2.2, dt);

    // Scroll velocity gives a short-lived swell in deformation and a vertical lag.
    const v = THREE.MathUtils.clamp(signals.scrollVelocity, -60, 60);
    swell.current = damp(swell.current, Math.abs(v) / 60, 3, dt);
    appear.current = damp(appear.current, 1, 1.2, dt);

    const motion = reduced ? 0 : 1;

    for (let i = 0; i < orbs.length; i += 1) {
      const orb = orbs[i];
      const mesh = meshes.current[i];
      if (!mesh) continue;
      const target = preset[i] || preset[preset.length - 1];
      const plane = planeAt(camera, target.z);
      const tx = target.x * plane.w * 0.5;
      const ty = target.y * plane.h * 0.5;
      const ts = target.s * plane.h;
      const st = orb.state;
      if (!st.ready) {
        Object.assign(st, { x: tx, y: ty, z: target.z, s: ts, ready: true });
      }
      // Slow travel between section layouts.
      const k = reduced ? 8 : 0.9;
      st.x = damp(st.x, tx, k, dt);
      st.y = damp(st.y, ty, k, dt);
      st.z = damp(st.z, target.z, k, dt);
      st.s = damp(st.s, ts, k, dt);

      const depth = THREE.MathUtils.mapLinear(st.z, -14, 2, 0.25, 1.2);
      const floatX = Math.sin(t * 0.11 * orb.speed + orb.phase) * plane.h * 0.035 * motion;
      const floatY = Math.cos(t * 0.09 * orb.speed + orb.phase * 1.3) * plane.h * 0.045 * motion;
      const leanX = -pointer.current.x * depth * 0.55 * motion;
      const leanY = -pointer.current.y * depth * 0.35 * motion;
      const lag = v * depth * 0.004 * motion;

      mesh.position.set(st.x + floatX + leanX, st.y + floatY + leanY + lag, st.z);
      const breathe = 1 + Math.sin(t * 0.35 + orb.phase) * 0.018 * motion;
      mesh.scale.setScalar(Math.max(0.0001, st.s * breathe * (0.6 + 0.4 * appear.current)));
      mesh.rotation.x = t * 0.03 * orb.speed * motion + orb.phase;
      mesh.rotation.y = t * 0.045 * orb.speed * motion;

      const u = orb.material.userData.uniforms;
      u.uTime.value = reduced ? 0 : t * 0.55 * orb.speed;
      u.uAmp.value = damp(u.uAmp.value, baseAmp(i) * (1 + swell.current * 0.5), 4, dt);
    }
  });

  return (
    <group>
      {orbs.map((orb, i) => (
        <mesh
          key={i}
          ref={(m) => {
            meshes.current[i] = m;
          }}
          geometry={geometry}
          material={orb.material}
          frustumCulled={false}
          renderOrder={-1}
        />
      ))}
    </group>
  );
}
