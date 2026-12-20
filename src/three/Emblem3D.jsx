import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { appStore } from '../lib/store.js';
import { getAnchors } from './anchors.js';
import { crestReliefParts, reliefExtent } from './crestGeometry.js';
import { easeOutCubic, rectToWorld } from './frame.js';
import { compileBeforeFirstDraw, stagePMREM } from './warmup.js';
import { wakeStage } from './stageSignals.js';

/*
 * Cinematic 3D crest: the recreated InnoVigil logo (src/brand/crest.js) as an
 * enamelled, metal-struck badge (geometry in src/three/crestGeometry.js),
 * shown at 'emblem' anchors (startup sequence, About hero).
 *
 * Polished gold (border, V, ring), blue enamel (shield facets, ring edge and
 * back face), brushed silver (I, camera) and dark lens glass. The crest has its
 * own small reflection studio (a soft key in front, strip lights at the sides,
 * a faint gold kick) so the metal reads bright on the navy page without
 * changing the shared studio that lights the CCTV model and the orbs.
 *
 * Motion is slow: a short entrance turn, then a gentle sway. Reduced motion
 * shows the crest at rest, turned slightly so the relief is visible.
 *
 * Start-up cost stays off the main thread: the geometry is built in idle
 * callbacks, the reflection studio is filtered by the stage's prepared PMREM
 * generator and the programs are linked in the background (./warmup.js). The
 * crest reports crest: 'ready' (and may be drawn) only after that.
 */

const MOTION = {
  rest: { yaw: -0.08, pitch: 0.03 },
  sway: { yaw: 0.2, yawSpeed: 0.27, pitch: 0.045, pitchSpeed: 0.19 },
  entrance: { yaw: -0.85, seconds: 1.9 },
};

/** Reflection studio for the crest's metals (filtered once into a PMREM). Caller disposes. */
function createCrestStudio() {
  const scene = new THREE.Scene();
  // Deep navy surround: unlit reflections read as navy rather than black.
  scene.background = new THREE.Color('#0b1830');
  const plane = new THREE.PlaneGeometry(1, 1);
  const created = [];
  const panel = (color, intensity, [w, h], position) => {
    const material = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(intensity), side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(plane, material);
    mesh.scale.set(w, h, 1);
    mesh.position.set(...position);
    mesh.lookAt(0, 0, 0);
    scene.add(mesh);
    created.push(material);
  };
  // Key softbox in front, wide enough that the flat gold faces keep reflecting
  // it through the whole sway; a dimmer surround softens its edge.
  panel('#fff4e2', 1.15, [11, 5], [-1.2, 1.2, 7.5]);
  panel('#e9eef7', 0.32, [18, 9], [0, 0, 9]);
  panel('#dce7f6', 0.45, [9, 3], [3.5, -3.6, 6.5]); // cool fill, in front and low right
  panel('#ffffff', 2, [12, 5], [0, 8, 1]); // overhead: top bevels
  panel('#fff0dc', 2.4, [1.2, 11], [-8, 0.5, 2.5]); // warm strip, left edges
  panel('#d6e4f7', 1.5, [1.2, 11], [8, 0, 2]); // cool strip, right edges
  panel('#e5c77d', 1.8, [7, 0.7], [5.5, -2.5, -5]); // gold kick, low right behind
  return {
    scene,
    dispose: () => {
      plane.dispose();
      created.forEach((m) => m.dispose());
    },
  };
}

/** The crest studio as a PMREM, without waiting on shader links. Caller disposes the render target. */
async function createCrestEnvironment(gl, camera) {
  const pmrem = await stagePMREM(gl);
  const studio = createCrestStudio();
  try {
    await compileBeforeFirstDraw(gl, studio.scene, camera, null, { offscreen: true });
    return pmrem.fromScene(studio.scene, 0.03, 0.1, 100, { size: 256 });
  } finally {
    studio.dispose();
  }
}

function createMaterials() {
  // Always in the transparent pass, so the fade never triggers a program switch.
  const physical = (options) => new THREE.MeshPhysicalMaterial({ vertexColors: true, transparent: true, ...options });
  return {
    gold: physical({ metalness: 0.85, roughness: 0.22, clearcoat: 0.2, clearcoatRoughness: 0.16, envMapIntensity: 1.9 }),
    // Low reflection strength: the softbox that makes the gold bright would
    // otherwise lay a grey veil over the deep blues.
    enamel: physical({ metalness: 0.05, roughness: 0.32, clearcoat: 0.5, clearcoatRoughness: 0.08, envMapIntensity: 0.35 }),
    silver: physical({
      metalness: 0.8,
      roughness: 0.3,
      anisotropy: 0.55,
      anisotropyRotation: Math.PI / 2,
      clearcoat: 0.25,
      clearcoatRoughness: 0.2,
      envMapIntensity: 1.35,
    }),
    camera: physical({ metalness: 0.45, roughness: 0.34, anisotropy: 0.35, clearcoat: 0.6, clearcoatRoughness: 0.14, envMapIntensity: 1.25 }),
    glass: physical({ metalness: 0, roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 1.8 }),
    iris: physical({ metalness: 0.2, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.4 }),
    // The logo's painted glint: unlit, so it stays white.
    glint: new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, toneMapped: false }),
    // Writes depth only: cuts the thin gap between the ring and the shield.
    occluder: new THREE.MeshBasicMaterial({ colorWrite: false, transparent: true }),
  };
}

/**
 * Builds the crest a part at a time in idle callbacks, so a cold start never
 * blocks the startup animation for long. Returns null until it is complete.
 */
function useCrestRelief() {
  const [relief, setRelief] = useState(null);
  useEffect(() => {
    const steps = crestReliefParts();
    const parts = [];
    let cancelled = false;
    let handle = 0;
    let unsubscribe = null;
    // Each callback works for its idle time, but at least ~8 ms, so a busy main
    // thread (slow GPU, startup animation) still finishes the crest in a few frames.
    // A single part can take 20–60 ms (bevelled extrusions on a laptop CPU).
    const idle = window.requestIdleCallback
      ? (cb) => window.requestIdleCallback(cb, { timeout: 60 })
      : (cb) => window.setTimeout(() => cb({ timeRemaining: () => 0 }), 16);
    const cancelIdle = window.cancelIdleCallback ? (h) => window.cancelIdleCallback(h) : (h) => window.clearTimeout(h);
    // Once the startup sequence has shown the flat emblem instead, nothing needs the
    // crest before the page appears: the remaining parts wait for the hand-over
    // rather than compete with the animation.
    const deferred = () => {
      const s = appStore.get();
      return s.intro === 'playing' && s.introCrest === 'closed';
    };
    const schedule = () => {
      if (!deferred()) {
        handle = idle(work);
        return;
      }
      if (unsubscribe) return;
      unsubscribe = appStore.subscribe(() => {
        if (deferred() || cancelled) return;
        unsubscribe();
        unsubscribe = null;
        schedule();
      });
    };
    const work = (deadline) => {
      if (cancelled) return;
      if (deferred()) {
        schedule();
        return;
      }
      const until = performance.now() + Math.max(8, deadline.timeRemaining() - 2);
      do {
        const next = steps.next();
        if (next.done) {
          setRelief({ parts, ...reliefExtent(parts) });
          return;
        }
        parts.push(next.value);
      } while (performance.now() < until);
      schedule();
    };
    schedule();
    return () => {
      cancelled = true;
      cancelIdle(handle);
      unsubscribe?.();
      appStore.set({ crest: 'idle' });
      parts.forEach((p) => p.geometry.dispose());
    };
  }, []);
  return relief;
}

export default function Emblem3D({ reduced }) {
  const gl = useThree((s) => s.gl);
  const camera = useThree((s) => s.camera);
  const scene = useThree((s) => s.scene);
  const size = useThree((s) => s.size);
  const invalidate = useThree((s) => s.invalidate);
  const relief = useCrestRelief();
  const mats = useMemo(() => createMaterials(), []);
  const metals = useMemo(() => Object.values(mats).filter((m) => m.isMeshPhysicalMaterial), [mats]);
  const [lit, setLit] = useState(false); // the reflection studio is attached
  // The crest stays hidden until its programs are linked (./warmup.js).
  const compiled = useRef(false);

  useEffect(() => {
    // DEV only: live material tuning from the console or a capture script.
    if (import.meta.env.DEV) window.__ivCrestMaterials = mats;
    return () => Object.values(mats).forEach((m) => m.dispose());
  }, [mats]);

  // The crest's own reflection studio (see createCrestStudio), before the first compile:
  // the reflection map is part of the program.
  useEffect(() => {
    let cancelled = false;
    let target = null;
    createCrestEnvironment(gl, camera).then((t) => {
      if (cancelled) {
        t.dispose();
        return;
      }
      target = t;
      for (const m of metals) {
        m.envMap = t.texture;
        m.needsUpdate = true;
      }
      setLit(true);
    });
    return () => {
      cancelled = true;
      for (const m of metals) m.envMap = null;
      target?.dispose();
    };
  }, [gl, camera, metals]);

  const root = useRef(null);

  // Geometry built and studio attached: link the programs, then the startup may show the 3D crest.
  useEffect(() => {
    if (!relief || !lit) return undefined;
    let cancelled = false;
    compileBeforeFirstDraw(gl, root.current, camera, scene).then(() => {
      if (cancelled) return;
      compiled.current = true;
      // The flat emblems (startup, EmblemSlot) give way only once the crest can be drawn.
      appStore.set({ crest: 'ready' });
      invalidate();
    });
    return () => {
      cancelled = true;
      compiled.current = false;
      appStore.set({ crest: 'idle' });
    };
  }, [relief, lit, gl, camera, scene, invalidate]);

  const spin = useRef(null);
  const rim = useRef(null);
  const key = useRef(null);
  const live = useRef({ x: 0, y: 0, s: 0, appear: 0, ready: false, id: null, born: 0 });

  useFrame((state, delta) => {
    const g = root.current;
    if (!g) return;
    const dt = Math.min(delta, 1 / 20);
    const t = state.clock.elapsedTime;
    const L = live.current;
    const { intro, introEmblem } = appStore.get();

    // Use the first emblem anchor that is on screen (once the crest is built and compiled).
    let target = null;
    let rect = null;
    if (relief && compiled.current) {
      for (const a of getAnchors('emblem')) {
        // The startup anchor counts only while the sequence asks for the emblem;
        // page anchors only once the page is visible.
        if (a.options.intro ? !(introEmblem && intro === 'playing') : intro !== 'done') continue;
        const r = a.el.getBoundingClientRect();
        if (r.bottom > -r.height * 0.5 && r.top < size.height + r.height * 0.5 && r.width > 0) {
          target = a;
          rect = r;
          break;
        }
      }
    }

    if (target && target.id !== L.id) {
      L.id = target.id;
      L.born = t;
      L.ready = false;
    }
    L.appear = THREE.MathUtils.damp(L.appear, target ? 1 : 0, target ? 1.8 : 5, dt);
    if (!target && L.appear < 0.003) {
      g.visible = false;
      if (rim.current) rim.current.intensity = 0;
      if (key.current) key.current.intensity = 0;
      L.id = null;
      return;
    }
    g.visible = true;

    if (rect) {
      // `fill`: share of the slot the crest's bounding box fills (contain).
      const w = rectToWorld(rect, size, camera, 0);
      const s = (target.options.fill ?? 0.72) * Math.min(w.w / relief.width, w.h / relief.height);
      if (!L.ready) Object.assign(L, { x: w.x, y: w.y, s, ready: true });
      L.x = THREE.MathUtils.damp(L.x, w.x, 10, dt);
      L.y = THREE.MathUtils.damp(L.y, w.y, 10, dt);
      L.s = THREE.MathUtils.damp(L.s, s, 10, dt);
    }

    const a = easeOutCubic(L.appear);
    g.position.set(L.x, L.y, 0);
    g.scale.setScalar(Math.max(0.0001, L.s * (0.88 + 0.12 * a)));

    const { rest, sway, entrance } = MOTION;
    // DEV only: window.__ivCrestPose = { yaw, pitch } freezes the crest for look development.
    const pose = import.meta.env.DEV ? window.__ivCrestPose : null;
    if (pose) spin.current.rotation.set(pose.pitch ?? 0, pose.yaw ?? 0, 0);
    else if (reduced) spin.current.rotation.set(rest.pitch, rest.yaw, 0);
    else {
      const age = t - L.born;
      const turn = (1 - easeOutCubic(Math.min(1, age / entrance.seconds))) * entrance.yaw;
      spin.current.rotation.set(
        rest.pitch + Math.sin(t * sway.pitchSpeed) * sway.pitch,
        rest.yaw + Math.sin(t * sway.yawSpeed) * sway.yaw + turn,
        0,
      );
      // Every frame for the entrance turn and the fades; the sway alone runs at the ambient rate.
      if (age < entrance.seconds || (target ? L.appear < 0.995 : true)) wakeStage(300);
    }

    // Lights scaled to the crest's size: a warm key from the upper left front
    // and a cool rim from the upper right, behind.
    const radius = (Math.hypot(relief?.width ?? 0, relief?.height ?? 0) / 2) * L.s;
    if (rim.current) {
      rim.current.position.set(L.x + radius * 1.4, L.y + radius * 1.2, -radius * 1.1);
      rim.current.distance = radius * 6;
      rim.current.intensity = 12 * a * radius * radius;
    }
    if (key.current) {
      key.current.position.set(L.x - radius * 2, L.y + radius * 2.5, radius * 4);
      key.current.target.position.set(L.x, L.y, 0);
      key.current.target.updateMatrixWorld();
      key.current.intensity = 1.6 * a;
    }
    for (const m of Object.values(mats)) m.opacity = a;
  });

  return (
    <>
      <pointLight ref={rim} intensity={0} decay={1.2} color="#e6eef7" />
      <directionalLight ref={key} intensity={0} color="#fff3e4" />
      <group ref={root} visible={false}>
        <group ref={spin}>
          {relief?.parts.map((p) => (
            <mesh key={p.part} geometry={p.geometry} material={mats[p.material]} renderOrder={p.renderOrder} frustumCulled={false} />
          ))}
        </group>
      </group>
    </>
  );
}
