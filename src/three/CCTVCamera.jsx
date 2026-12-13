import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { appStore } from '../lib/store.js';
import { getAnchors } from './anchors.js';
import { angleDelta, blendAnchors, easeOutCubic, planeAt, rectToWorld, smoothstep } from './frame.js';
import { createFitter } from './framing.js';
import { signals } from './stageSignals.js';
import { CAMERA_LIGHTS, prepareCameraModel } from './cameraModel.js';

/*
 * The supplied CCTV model (references/innovigil-camera (3).glb, 670 triangles),
 * framed into DOM anchors. Loading: ./loadCameraModel.js (Stage passes the
 * loaded glTF in). Preparation, materials and lights: ./cameraModel.js.
 * Framing: ./framing.js (fit: 'bounds', the default) or the bounding sphere
 * (fit: 'sphere'). Anchor options are documented in ./anchors.js.
 *
 * Interaction
 *   desktop (fine pointer)  turns toward the mouse; slow patrol sweep when idle
 *   touch (phones, tablets) no pointer tracking: a slower sweep, a light bob and,
 *                           as the anchor scrolls up, a small extra turn (≤ 0.35 rad)
 *   reduced motion          rests at the anchor pose
 */

const lookDir = new THREE.Vector3();
const DEFAULT_POSE = { yaw: -2.05, pitch: -0.12, roll: 0 };
const SWEEP = {
  desktop: { yaw: 0.22, pitch: 0.05, speed: 0.32 },
  touch: { yaw: 0.16, pitch: 0.04, speed: 0.24 },
};
// Extra turn on touch devices as the anchor scrolls up (radians, at full progress).
const SCROLL_TURN = { yaw: 0.28, pitch: -0.14, max: 0.35 };
const BOB = 0.035; // of the model scale
const OVERRIDE_KEYS = ['yaw', 'pitch', 'roll', 'fill', 'offsetX', 'offsetY'];

const clampTurn = (v) => THREE.MathUtils.clamp(v, -SCROLL_TURN.max, SCROLL_TURN.max);

/** Anchor options with the phone overrides merged in. */
function anchorOptions(entry, isMobile) {
  return isMobile && entry.options.mobile ? { ...entry.options, ...entry.options.mobile } : entry.options;
}

/** 0 at the anchor's resting scroll position, 1 once it has moved ~55 % of the viewport up. */
function scrollProgress(rect, vh) {
  const centre = rect.top + rect.height / 2;
  const rest = Math.min(centre + window.scrollY, vh * 0.5);
  return smoothstep((rest - centre) / (vh * 0.55));
}

export default function CCTVCamera({ gltf, isMobile, touch = false, reduced }) {
  const { scene } = gltf;
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);
  const gl = useThree((s) => s.gl);

  // Centre and normalise a private clone so the cached GLTF stays pristine.
  const { model, led, status, created, points } = useMemo(
    () => prepareCameraModel(scene, { anisotropy: Math.min(8, gl.capabilities.getMaxAnisotropy?.() || 1) }),
    [scene, gl],
  );
  const fit = useMemo(() => createFitter(points), [points]);

  useEffect(() => () => created.forEach((m) => m.dispose()), [created]);
  useEffect(() => {
    appStore.set({ cameraModel: 'ready' });
    return () => {
      signals.cameraVisible = false;
    };
  }, []);

  const rig = useRef(null);
  const orient = useRef(null);
  const keyLight = useRef(null);
  const rimLight = useRef(null);
  const kickLight = useRef(null);
  const live = useRef({ x: 0, y: 0, s: 0, yaw: -2, pitch: -0.1, roll: 0, light: 0, appear: 0, ready: false, key: '' });
  const rects = useRef([]);

  useFrame((state, delta) => {
    const g = rig.current;
    if (!g) return;
    const dt = Math.min(delta, 1 / 20);
    const t = state.clock.elapsedTime;
    const L = live.current;
    const vh = size.height;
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
      signals.cameraVisible = false;
      if (keyLight.current) keyLight.current.intensity = 0;
      if (rimLight.current) rimLight.current.intensity = 0;
      if (kickLight.current) kickLight.current.intensity = 0;
    };
    if (L.appear < 0.002 && !allowed) {
      dark();
      return;
    }

    if (anchors.length > 0) {
      const blend = blendAnchors(rects.current, vh * 0.5, vh * 1.7);
      const A = { id: anchors[blend.a].id, options: anchorOptions(anchors[blend.a], isMobile), rect: rects.current[blend.a] };
      const B = { id: anchors[blend.b].id, options: anchorOptions(anchors[blend.b], isMobile), rect: rects.current[blend.b] };

      // Composition study (development builds only, removed from production):
      // window.__ivCameraOverride = { yaw, pitch, roll, fill, offsetX, offsetY }
      // replaces the resting pose of the first camera anchor in view.
      if (import.meta.env.DEV) {
        const override = window.__ivCameraOverride;
        if (override && typeof override === 'object') {
          const first = rects.current.findIndex((r) => r.bottom > 0 && r.top < vh);
          const apply = (o) => {
            const next = { ...o };
            for (const k of OVERRIDE_KEYS) if (Number.isFinite(override[k])) next[k] = override[k];
            return next;
          };
          if (first === blend.a) A.options = apply(A.options);
          if (first === blend.b) B.options = apply(B.options);
        }
      }

      const sweep = touch ? SWEEP.touch : SWEEP.desktop;
      const distance = camera.position.z;
      // World scale and pivot position that frame the model in an anchor box.
      const frame = (o, rect) => {
        const w = rectToWorld(rect, size, camera, 0);
        const fill = o.fill ?? 0.92;
        let s;
        let x = w.x;
        let y = w.y;
        if (o.fit === 'sphere') {
          s = (Math.min(w.w, w.h) * fill) / 2;
        } else {
          const pose = { yaw: o.yaw ?? DEFAULT_POSE.yaw, pitch: o.pitch ?? DEFAULT_POSE.pitch, roll: o.roll ?? DEFAULT_POSE.roll };
          const amp = { yaw: sweep.yaw * (o.track === false && !touch ? 0.4 : 1), pitch: sweep.pitch };
          const f = fit(pose, reduced ? { yaw: 0, pitch: 0 } : amp, w, { distance, fill, bob: reduced ? 0 : BOB });
          s = f.s;
          x += f.ox;
          y += f.oy;
        }
        // Intentional asymmetry: fractions of the slot size (offsetY > 0 moves down, as in CSS).
        x += (o.offsetX ?? 0) * w.w;
        y -= (o.offsetY ?? 0) * w.h;
        return { x, y, s };
      };
      const fa = frame(A.options, A.rect);
      const fb = blend.b === blend.a ? fa : frame(B.options, B.rect);
      const w = blend.w;
      const tx = THREE.MathUtils.lerp(fa.x, fb.x, w);
      const ty = THREE.MathUtils.lerp(fa.y, fb.y, w);
      const ts = THREE.MathUtils.lerp(fa.s, fb.s, w);
      const pick = (o, k) => o[k] ?? DEFAULT_POSE[k];
      const baseYaw = THREE.MathUtils.lerp(pick(A.options, 'yaw'), pick(B.options, 'yaw'), w);
      const basePitch = THREE.MathUtils.lerp(pick(A.options, 'pitch'), pick(B.options, 'pitch'), w);
      const baseRoll = THREE.MathUtils.lerp(pick(A.options, 'roll'), pick(B.options, 'roll'), w);
      const track = THREE.MathUtils.lerp(A.options.track === false ? 0 : 1, B.options.track === false ? 0 : 1, w);
      const light = THREE.MathUtils.lerp(A.options.light ?? 0.25, B.options.light ?? 0.25, w);

      if (!L.ready) {
        Object.assign(L, { x: tx, y: ty, s: ts, yaw: baseYaw, pitch: basePitch, roll: baseRoll, ready: true });
      }
      // Cut (no fly-through) when switching between distant anchors.
      const key = `${A.id}|${B.id}`;
      if (blend.cut && L.key && L.key !== key) Object.assign(L, { x: tx, y: ty, s: ts, yaw: baseYaw, pitch: basePitch });
      L.key = key;

      // Look direction: toward the mouse on desktop, a slow patrol sweep otherwise.
      let yaw = baseYaw;
      let pitch = basePitch;
      const pointerFresh = !touch && signals.pointer.active && performance.now() - signals.pointer.last < 4000;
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
          yaw = baseYaw + Math.sin(t * sweep.speed) * sweep.yaw * (touch ? 1 : Math.max(track, 0.4));
          pitch = basePitch + Math.sin(t * 0.21 + 1.1) * sweep.pitch;
        }
        if (touch) {
          // Scroll-responsive turn: eases in as the anchor scrolls up, reverses on the way back.
          const turn = (o, rect) => {
            if (o.scroll === false) return [0, 0];
            const p = scrollProgress(rect, vh);
            return [p * clampTurn(o.scrollYaw ?? SCROLL_TURN.yaw), p * clampTurn(o.scrollPitch ?? SCROLL_TURN.pitch)];
          };
          const ta = turn(A.options, A.rect);
          const tb = blend.b === blend.a ? ta : turn(B.options, B.rect);
          yaw += THREE.MathUtils.lerp(ta[0], tb[0], w);
          pitch += THREE.MathUtils.lerp(ta[1], tb[1], w);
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

    // Skip drawing when the camera is entirely off screen (radius 1 around the pivot).
    const plane = planeAt(camera, 0);
    const offscreen = Math.abs(L.y) - L.s > plane.h / 2 + 0.5 || Math.abs(L.x) - L.s > plane.w / 2 + 0.5;
    if (offscreen) {
      dark();
      return;
    }
    g.visible = true;
    signals.cameraVisible = true;

    const a = easeOutCubic(L.appear);
    const bob = reduced ? 0 : Math.sin(t * 0.9) * L.s * BOB;
    g.position.set(L.x, L.y + bob, 0);
    g.scale.setScalar(Math.max(0.0001, L.s * (0.82 + 0.18 * a)));
    const o = orient.current;
    o.rotation.set(L.roll + (reduced ? 0 : Math.sin(t * 0.5) * 0.025), L.yaw + (1 - a) * 0.8, L.pitch, 'YZX');

    // Status light: restrained champagne, slow and shallow pulse.
    led.emissiveIntensity = reduced ? status.intensity : status.intensity + Math.sin(t * 2.4) * status.pulse;
    const s = L.s;
    const { key, rim, kick } = CAMERA_LIGHTS;
    if (keyLight.current) {
      keyLight.current.intensity = key.intensity * a;
      keyLight.current.position.set(L.x + key.offset[0] * s, L.y + key.offset[1] * s, key.offset[2] * s);
      keyLight.current.target.position.set(L.x, L.y, 0);
      keyLight.current.target.updateMatrixWorld();
    }
    if (rimLight.current) {
      // Blue rim from below and behind: catches the lower edges, never floods the faces.
      rimLight.current.intensity = (rim.base + L.light * rim.perLight) * a * s * s;
      rimLight.current.position.set(L.x + rim.offset[0] * s, L.y + rim.offset[1] * s, rim.offset[2] * s);
      rimLight.current.distance = s * rim.distance;
    }
    if (kickLight.current) {
      kickLight.current.intensity = kick.intensity * a * s * s;
      kickLight.current.position.set(L.x + kick.offset[0] * s, L.y + kick.offset[1] * s, kick.offset[2] * s);
      kickLight.current.distance = s * kick.distance;
    }
  });

  return (
    <>
      <directionalLight ref={keyLight} intensity={0} color={CAMERA_LIGHTS.key.color} />
      <pointLight ref={rimLight} intensity={0} decay={CAMERA_LIGHTS.rim.decay} color={CAMERA_LIGHTS.rim.color} />
      <pointLight ref={kickLight} intensity={0} decay={CAMERA_LIGHTS.kick.decay} color={CAMERA_LIGHTS.kick.color} />
      <group ref={rig} visible={false}>
        <group ref={orient}>
          <primitive object={model} />
        </group>
      </group>
    </>
  );
}
