import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { materials as palette } from '../design/tokens.js';
import { createOrbGeometry } from './orbGeometry.js';
import { createOrbMaterial } from './orbMaterial.js';
import { getPreset, ORB_COUNT_DESKTOP, ORB_COUNT_MOBILE } from './orbPresets.js';
import { planeAt } from './frame.js';
import { signals, wakeStage } from './stageSignals.js';
import { compileBeforeFirstDraw, stagePMREM } from './warmup.js';

const damp = THREE.MathUtils.damp;
const baseAmp = (i) => 0.17 + (i % 3) * 0.03;
// Where an orb rests when the preset has no slot for it (normalised units).
const PARKED = { x: 1.6, y: 0, z: -10, s: 0.05 };

/** Exit target for an orb leaving the layout: outward past the nearest side edge, smaller. */
function exitFrom(last) {
  const side = last.x >= 0 ? 1 : -1;
  return { x: last.x + side * 0.6, y: last.y * 1.1, z: last.z, s: last.s * 0.7 };
}

/**
 * Procedural metallic orbs. One shared geometry, one material per orb (for its
 * own noise seed). Each orb eases toward the layout of the section at the
 * viewport centre, floats on slow Lissajous paths, leans away from the mouse
 * (desktop) and swells slightly with scroll velocity. Orbs without a slot in
 * the current preset drift outward and fade; once all are faded they are not
 * drawn at all and `signals.orbsHidden` lets the stage stop rendering.
 */
export default function Orbs({ isMobile, tier, reduced }) {
  const count = isMobile ? ORB_COUNT_MOBILE : ORB_COUNT_DESKTOP;
  // Subdivision per tier. Normals are rebuilt in the vertex shader from the
  // displacement field, so silhouettes stay smooth at moderate detail.
  const detail = tier === 'high' ? 28 : tier === 'mid' ? 18 : 12;
  const camera = useThree((s) => s.camera);
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const invalidate = useThree((s) => s.invalidate);
  const group = useRef(null);
  // The orbs stay hidden until their shader program is linked (./warmup.js).
  const compiled = useRef(false);

  // An indexed geodesic sphere (each vertex shared by ~6 triangles), so the
  // vertex shader's six noise samples run once per vertex; built directly
  // rather than welding IcosahedronGeometry (./orbGeometry.js).
  const geometry = useMemo(() => createOrbGeometry(detail), [detail]);
  const orbs = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        // Dimmer than Phase 2: softer reflections and a fainter rim, so the orbs
        // stay ambient depth at the edges and never compete with type or the camera.
        const material = createOrbMaterial({
          seed: i * 7.31 + 1.7,
          amp: baseAmp(i),
          freq: 0.38 + (i % 2) * 0.12,
          roughness: 0.42 + (i % 3) * 0.05,
          color: palette.orbBase,
          rim: palette.orbRim,
          rimStrength: 0.14,
          clearcoat: 0.4,
          clearcoatRoughness: 0.26,
          envMapIntensity: 0.9,
        });
        material.userData.uniforms.uPull.value.set(Math.sin(i * 2.1), Math.cos(i * 1.3), 0.4).normalize();
        return {
          material,
          phase: i * 1.618,
          speed: 0.6 + (i % 4) * 0.12,
          last: null, // last slot this orb had (normalised preset entry)
          // live state (world units), initialised on first frame
          state: { x: 0, y: 0, z: -6, s: 0, o: 0, ready: false },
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

  // Compile in the background once the PMREM filters are linked: the first compile of
  // a physical material also converts the stage environment (StudioEnvironment) into
  // a PMREM, which would otherwise link those filters on the main thread.
  useEffect(() => {
    let cancelled = false;
    compiled.current = false;
    signals.orbsReady = false;
    stagePMREM(gl)
      .then(() => (cancelled ? undefined : compileBeforeFirstDraw(gl, group.current, camera, scene)))
      .then(() => {
        if (cancelled) return;
        compiled.current = true;
        signals.orbsReady = true;
        invalidate();
      });
    return () => {
      cancelled = true;
    };
  }, [gl, camera, scene, invalidate, orbs, geometry]);

  const meshes = useRef([]);
  const pointer = useRef({ x: 0, y: 0 });
  const swell = useRef(0);
  const shownPreset = useRef('');

  useFrame((state, delta) => {
    const dt = Math.min(delta, 1 / 20);
    const t = state.clock.elapsedTime;
    const preset = getPreset(signals.orbPreset, isMobile);
    // A new section layout: the orbs travel for ~3 s, drawn at full frame rate.
    if (shownPreset.current !== signals.orbPreset) {
      shownPreset.current = signals.orbPreset;
      wakeStage(3000);
    }

    // Pointer parallax (desktop mouse only), eased.
    const px = signals.pointer.active && !isMobile ? signals.pointer.x : 0;
    const py = signals.pointer.active && !isMobile ? signals.pointer.y : 0;
    pointer.current.x = damp(pointer.current.x, px, 2.2, dt);
    pointer.current.y = damp(pointer.current.y, py, 2.2, dt);

    // Scroll velocity gives a short-lived swell in deformation and a vertical lag.
    const v = THREE.MathUtils.clamp(signals.scrollVelocity, -60, 60);
    swell.current = damp(swell.current, Math.abs(v) / 60, 3, dt);

    const motion = reduced ? 0 : 1;
    let drawn = 0;
    // DEV only: window.__ivNoOrbs hides the orbs at once (camera measurements in capture scripts).
    const hideAll = (import.meta.env.DEV && window.__ivNoOrbs === true) || !compiled.current;

    for (let i = 0; i < orbs.length; i += 1) {
      const orb = orbs[i];
      const mesh = meshes.current[i];
      if (!mesh) continue;
      if (hideAll) {
        mesh.visible = false;
        continue;
      }
      const slot = preset[i];
      if (slot) orb.last = slot;
      const target = slot || exitFrom(orb.last || PARKED);
      const plane = planeAt(camera, target.z);
      const tx = target.x * plane.w * 0.5;
      const ty = target.y * plane.h * 0.5;
      const ts = target.s * plane.h;
      const st = orb.state;
      if (!st.ready) Object.assign(st, { x: tx, y: ty, z: target.z, s: ts, o: 0, ready: true });
      // Slow travel between section layouts; fade in gently, out a little faster.
      const k = reduced ? 8 : 0.9;
      st.x = damp(st.x, tx, k, dt);
      st.y = damp(st.y, ty, k, dt);
      st.z = damp(st.z, target.z, k, dt);
      st.s = damp(st.s, ts, k, dt);
      st.o = damp(st.o, slot ? 1 : 0, reduced ? 8 : slot ? 1.2 : 1.7, dt);
      if (!slot && st.o < 0.004) st.o = 0;

      if (st.o <= 0) {
        mesh.visible = false;
        continue;
      }
      mesh.visible = true;
      drawn += 1;

      const depth = THREE.MathUtils.mapLinear(st.z, -14, 2, 0.25, 1.2);
      const floatX = Math.sin(t * 0.11 * orb.speed + orb.phase) * plane.h * 0.035 * motion;
      const floatY = Math.cos(t * 0.09 * orb.speed + orb.phase * 1.3) * plane.h * 0.045 * motion;
      const leanX = -pointer.current.x * depth * 0.55 * motion;
      const leanY = -pointer.current.y * depth * 0.35 * motion;
      const lag = v * depth * 0.004 * motion;

      mesh.position.set(st.x + floatX + leanX, st.y + floatY + leanY + lag, st.z);
      const breathe = 1 + Math.sin(t * 0.35 + orb.phase) * 0.018 * motion;
      mesh.scale.setScalar(Math.max(0.0001, st.s * breathe * (0.6 + 0.4 * st.o)));
      mesh.rotation.x = t * 0.03 * orb.speed * motion + orb.phase;
      mesh.rotation.y = t * 0.045 * orb.speed * motion;

      orb.material.opacity = st.o;
      const u = orb.material.userData.uniforms;
      u.uTime.value = reduced ? 0 : t * 0.55 * orb.speed;
      u.uAmp.value = damp(u.uAmp.value, baseAmp(i) * (1 + swell.current * 0.5), 4, dt);
    }
    signals.orbsHidden = drawn === 0;
  });

  return (
    <group ref={group}>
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
          visible={false}
        />
      ))}
    </group>
  );
}
