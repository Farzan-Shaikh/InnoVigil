import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { colors } from '../design/tokens.js';
import { appStore } from '../lib/store.js';
import { getAnchors } from './anchors.js';
import { angleDelta, blendAnchors, easeOutCubic, planeAt, rectToWorld } from './frame.js';
import { signals } from './stageSignals.js';
import { prepareCameraModel } from './cameraModel.js';

const lookDir = new THREE.Vector3();

/*
 * The supplied CCTV model (references/innovigil-camera (3).glb, 670 triangles),
 * framed into DOM anchors. Loading: ./loadCameraModel.js (Stage passes the
 * loaded glTF in). Preparation and materials: ./cameraModel.js.
 */

export default function CCTVCamera({ gltf, isMobile, reduced }) {
  const { scene } = gltf;
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);

  // Centre and normalise a private clone so the cached GLTF stays pristine.
  const { model, led, created } = useMemo(() => prepareCameraModel(scene), [scene]);

  useEffect(() => () => created.forEach((m) => m.dispose()), [created]);
  useEffect(() => {
    appStore.set({ cameraModel: 'ready' });
  }, []);

  const rig = useRef(null);
  const orient = useRef(null);
  const keyLight = useRef(null);
  const accent = useRef(null);
  const live = useRef({ x: 0, y: 0, s: 0, yaw: -2, pitch: -0.1, roll: 0, light: 0, appear: 0, ready: false, key: '' });
  const rects = useRef([]);

  useFrame((state, delta) => {
    const g = rig.current;
    if (!g) return;
    const dt = Math.min(delta, 1 / 20);
    const t = state.clock.elapsedTime;
    const L = live.current;
    // Anchors that are laid out (display:none anchors report an empty box).
    const anchors = [];
    let count = 0;
    for (const a of getAnchors('camera')) {
      const r = a.el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      anchors.push(a);
      rects.current[count] = r;
      count += 1;
    }
    rects.current.length = count;

    // Hidden until the startup sequence has handed over to the page.
    const allowed = appStore.get().intro === 'done' && anchors.length > 0;
    L.appear = THREE.MathUtils.damp(L.appear, allowed ? 1 : 0, allowed ? 1.6 : 6, dt);
    const dark = () => {
      g.visible = false;
      if (keyLight.current) keyLight.current.intensity = 0;
      if (accent.current) accent.current.intensity = 0;
    };
    if (L.appear < 0.002 && !allowed) {
      dark();
      return;
    }

    if (anchors.length > 0) {
      const vh = size.height;
      const blend = blendAnchors(rects.current, vh * 0.5, vh * 1.7);
      // Anchors may carry `mobile` overrides (e.g. a more frontal yaw).
      const opts = (entry) => (isMobile && entry.options.mobile ? { ...entry.options, ...entry.options.mobile } : entry.options);
      const A = { id: anchors[blend.a].id, options: opts(anchors[blend.a]) };
      const B = { id: anchors[blend.b].id, options: opts(anchors[blend.b]) };
      const wa = rectToWorld(rects.current[blend.a], size, camera, 0);
      const wb = rectToWorld(rects.current[blend.b], size, camera, 0);
      const w = blend.w;
      const fill = (o) => o.fill ?? 0.92;
      const sa = (Math.min(wa.w, wa.h) * fill(A.options)) / 2;
      const sb = (Math.min(wb.w, wb.h) * fill(B.options)) / 2;
      const tx = THREE.MathUtils.lerp(wa.x, wb.x, w);
      const ty = THREE.MathUtils.lerp(wa.y, wb.y, w);
      const ts = THREE.MathUtils.lerp(sa, sb, w);
      const baseYaw = THREE.MathUtils.lerp(A.options.yaw ?? -2.05, B.options.yaw ?? -2.05, w);
      const basePitch = THREE.MathUtils.lerp(A.options.pitch ?? -0.12, B.options.pitch ?? -0.12, w);
      const baseRoll = THREE.MathUtils.lerp(A.options.roll ?? 0, B.options.roll ?? 0, w);
      const track = THREE.MathUtils.lerp(A.options.track === false ? 0 : 1, B.options.track === false ? 0 : 1, w);
      const light = THREE.MathUtils.lerp(A.options.light ?? 0.25, B.options.light ?? 0.25, w);

      if (!L.ready) {
        Object.assign(L, { x: tx, y: ty, s: ts, yaw: baseYaw, pitch: basePitch, roll: baseRoll, ready: true });
      }
      // Cut (no fly-through) when switching between distant anchors.
      const key = `${A.id}|${B.id}`;
      if (blend.cut && L.key && L.key !== key) Object.assign(L, { x: tx, y: ty, s: ts, yaw: baseYaw, pitch: basePitch });
      L.key = key;

      // Look direction: toward the pointer on desktop, a slow patrol sweep otherwise.
      let yaw = baseYaw;
      let pitch = basePitch;
      const pointerFresh = signals.pointer.active && performance.now() - signals.pointer.last < 4000;
      if (!reduced) {
        if (!isMobile && pointerFresh && track > 0) {
          const plane = planeAt(camera, 0);
          const dir = lookDir
            .set((signals.pointer.x * plane.w) / 2 - L.x, (signals.pointer.y * plane.h) / 2 - L.y, plane.h * 0.55)
            .normalize();
          const yawTo = Math.atan2(-dir.z, dir.x);
          const pitchTo = Math.asin(THREE.MathUtils.clamp(dir.y, -1, 1));
          yaw = baseYaw + THREE.MathUtils.clamp(angleDelta(baseYaw, yawTo), -0.62, 0.62) * track;
          pitch = basePitch + THREE.MathUtils.clamp(pitchTo - basePitch, -0.32, 0.32) * track;
        } else {
          yaw = baseYaw + Math.sin(t * 0.32) * 0.22 * Math.max(track, 0.4);
          pitch = basePitch + Math.sin(t * 0.21 + 1.1) * 0.05;
        }
      }

      // Damped follow. Position follows the layout closely; orientation is lazier.
      L.x = THREE.MathUtils.damp(L.x, tx, 9, dt);
      L.y = THREE.MathUtils.damp(L.y, ty, 9, dt);
      L.s = THREE.MathUtils.damp(L.s, ts, 9, dt);
      L.yaw += angleDelta(L.yaw, yaw) * (1 - Math.exp(-2.4 * dt));
      L.pitch = THREE.MathUtils.damp(L.pitch, pitch, 2.4, dt);
      L.roll = THREE.MathUtils.damp(L.roll, baseRoll, 2.4, dt);
      L.light = THREE.MathUtils.damp(L.light, light, 2, dt);
    }

    // Skip drawing when the camera is entirely off screen.
    const plane = planeAt(camera, 0);
    const offscreen = Math.abs(L.y) - L.s > plane.h / 2 + 0.5 || Math.abs(L.x) - L.s > plane.w / 2 + 0.5;
    if (offscreen) {
      dark();
      return;
    }
    g.visible = true;

    const a = easeOutCubic(L.appear);
    const bob = reduced ? 0 : Math.sin(t * 0.9) * L.s * 0.035;
    g.position.set(L.x, L.y + bob, 0);
    g.scale.setScalar(Math.max(0.0001, L.s * (0.82 + 0.18 * a)));
    const o = orient.current;
    o.rotation.set(L.roll + (reduced ? 0 : Math.sin(t * 0.5) * 0.025), L.yaw + (1 - a) * 0.8, L.pitch, 'YZX');

    // Recording LED: slow, steady pulse.
    led.emissiveIntensity = reduced ? 1.2 : 1 + Math.sin(t * 2.4) * 0.45;
    if (keyLight.current) {
      keyLight.current.intensity = 3.2 * a;
      keyLight.current.position.set(L.x - L.s * 2.5, L.y + L.s * 3.5, L.s * 5);
      keyLight.current.target.position.set(L.x, L.y, 0);
      keyLight.current.target.updateMatrixWorld();
    }
    if (accent.current) {
      // Red rim from below and behind: catches the lower edges, never floods the faces.
      accent.current.intensity = (0.5 + L.light * 5) * a * L.s * L.s;
      accent.current.position.set(L.x + L.s * 0.3, L.y - L.s * 1.35, -L.s * 0.9);
      accent.current.distance = L.s * 3.2;
    }
  });

  return (
    <>
      <directionalLight ref={keyLight} intensity={0} color="#f3efe8" />
      <pointLight ref={accent} intensity={0} decay={1.4} color={colors.blue500} />
      <group ref={rig} visible={false}>
        <group ref={orient}>
          <primitive object={model} />
        </group>
      </group>
    </>
  );
}
