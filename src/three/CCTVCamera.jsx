import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { appStore, useAppStore, waitFor } from '../lib/store.js';
import { isSoftwareRenderer } from '../lib/device.js';
import { getAnchors, onAnchorsChange } from './anchors.js';
import { angleDelta, blendAnchors, planeAt, rectToWorld, smoothstep } from './frame.js';
import { createFitter, envelopeBounds, sweepPoses } from './framing.js';
import { signals, wakeStage } from './stageSignals.js';
import { CAMERA_LIGHTS, attachLensEnvironment, attachLensEnvironmentAsync, prepareCameraModel } from './cameraModel.js';
import { compileBeforeFirstDraw, stagePMREM, whenIdle } from './warmup.js';
import {
  MOTION,
  anchorOptions,
  entranceEase,
  entranceOffset,
  fitEnvelope,
  frameAnchor,
  interactionRange,
  placeLights,
  restPose,
  springStep,
  trackOffsets,
} from './cameraRig.js';
import { cameraInput, resetCameraInput } from './cameraInput.js';

/*
 * The supplied CCTV model (references/innovigil-camera (3).glb, 670 triangles),
 * framed into DOM anchors. Loading: ./loadCameraModel.js (Stage passes the
 * loaded glTF in). Preparation, materials and lights: ./cameraModel.js.
 * Placement, view compensation, motion constants and the light rig:
 * ./cameraRig.js (shared with the still renderer). Anchor options:
 * ./anchors.js, ./cameraPoses.js. Touch input: ./cameraInput.js.
 *
 * Visibility. The camera is drawn only while
 *   - the startup sequence has handed over,
 *   - the route-transition panel is not fully covering the page ('hold'), and
 *   - a camera anchor of the current route is registered and laid out.
 * Anything else hides it in the same frame: there is no exit animation, so it
 * can never be seen over another page. Leaving Home unregisters the anchors in
 * React's commit; a synchronous listener then hides the camera and redraws the
 * canvas before the browser paints the new page, whatever the frame-loop mode
 * (a paused or throttled loop would otherwise keep showing the last frame).
 *
 * Sequence at each appearance (first load, after the intro, after a route change)
 *   hand-over  drawn behind the slot's pre-rendered still at exactly the still's
 *              pose and framing (rest + `entrance`, no motion). After a few
 *              frames on screen it reports cameraModel: 'drawn' and CameraSlot
 *              cross-fades the still out (identical pictures: no jump).
 *   turn       one eased turn from the hand-over pose into the rest pose
 *              (skipped with reduced motion). Input already counts.
 *   live       the idle sweep fades in while nobody interacts.
 *
 * Orientation = rest pose (+ view compensation) + entrance turn + idle sweep
 *             + interaction offset. The interaction offset is a critically
 *             damped spring (cameraRig.springStep) toward the pointer target on
 *             desktop, set directly by the finger while dragging on touch
 *             screens, then carried by momentum, held, and eased back to rest.
 * Reduced motion: no entrance turn, sweep, float, pointer tracking or momentum;
 * a drag still turns the camera (it is the visitor's own movement).
 *
 * Warm-up. Linking the camera's programs at its first draw cost ~0.9 s of
 * main-thread time at the hand-over on a laptop GPU. Once the stage has drawn
 * (or the startup has ended) the lens studio and the programs are prepared in
 * the background (./warmup.js) and the textures uploaded in idle time; the
 * camera is drawn only after that (the still covers the slot meanwhile).
 * Software rasterisers (tests only) compile synchronously whatever the order,
 * so there the lens studio is built at the hand-over as before.
 */

const lookDir = new THREE.Vector3();
// Extra turn on touch devices as the anchor scrolls up (radians, at full progress).
const SCROLL_TURN = { yaw: 0.28, pitch: -0.14, max: 0.35 };
// Frames drawn on screen at the hand-over pose before the still may fade.
const DRAWN_FRAMES = 3;
const OVERRIDE_KEYS = ['yaw', 'pitch', 'roll', 'fill', 'offsetX', 'offsetY'];

const clampTurn = (v) => THREE.MathUtils.clamp(v, -SCROLL_TURN.max, SCROLL_TURN.max);
const clamp = THREE.MathUtils.clamp;

/** 0 at the anchor's resting scroll position, 1 once it has moved ~55 % of the viewport up. */
function scrollProgress(rect, vh) {
  const centre = rect.top + rect.height / 2;
  const rest = Math.min(centre + window.scrollY, vh * 0.5);
  return smoothstep((rest - centre) / (vh * 0.55));
}

function setModelState(next) {
  const current = appStore.get().cameraModel;
  if (current !== 'failed' && current !== next) appStore.set({ cameraModel: next });
}

/** Camera anchors that belong to the current route (layout is checked per frame). */
function routeAnchors(pathname) {
  return getAnchors('camera').filter((a) => !a.options.route || a.options.route === pathname);
}

/** True while the camera may be drawn at all (layout aside). */
function cameraAllowed() {
  const { intro, transition, pathname } = appStore.get();
  return intro === 'done' && transition !== 'hold' && routeAnchors(pathname).length > 0;
}

/**
 * The camera's lights (CAMERA_LIGHTS), mounted with the stage before the model has
 * loaded and dark until the camera is drawn. three.js builds the number of lights
 * into every lit program, so lights arriving with the model made the orbs and the
 * crest compile again (0.26–0.31 s on the main thread, measured during the startup).
 * `lightsRef.current` receives { key, edge, rim, kick }, read by CCTVCamera.
 */
export function CameraLights({ lightsRef }) {
  const { key, edge, rim, kick } = CAMERA_LIGHTS;
  return (
    <>
      <directionalLight ref={(l) => void (lightsRef.current.key = l)} intensity={0} color={key.color} />
      {edge ? <directionalLight ref={(l) => void (lightsRef.current.edge = l)} intensity={0} color={edge.color} /> : null}
      <pointLight ref={(l) => void (lightsRef.current.rim = l)} intensity={0} decay={rim.decay} color={rim.color} />
      <pointLight ref={(l) => void (lightsRef.current.kick = l)} intensity={0} decay={kick.decay} color={kick.color} />
    </>
  );
}

let stageHost = null;
/** Test and tooling hooks on the stage element: data-camera, data-camera-yaw (mrad, interaction offset). */
function report(state, yaw) {
  if (!stageHost || !stageHost.isConnected) stageHost = document.querySelector('[data-stage="webgl"]');
  if (!stageHost) return;
  if (stageHost.dataset.camera !== state) stageHost.dataset.camera = state;
  const mrad = String(Math.round(yaw * 1000));
  if (stageHost.dataset.cameraYaw !== mrad) stageHost.dataset.cameraYaw = mrad;
}

export default function CCTVCamera({ gltf, lightsRef, isMobile, touch = false, reduced }) {
  const { scene: source } = gltf;
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const invalidate = useThree((s) => s.invalidate);

  // Centre and normalise a private clone so the cached GLTF stays pristine.
  // (The anisotropy limit was read when the canvas was created: Stage.jsx.)
  const { model, led, lens, status, created, points } = useMemo(
    () => prepareCameraModel(source, { anisotropy: Math.min(8, gl.capabilities.getMaxAnisotropy?.() || 1) }),
    [source, gl],
  );
  const fit = useMemo(() => createFitter(points), [points]);

  useEffect(() => () => created.forEach((m) => m.dispose()), [created]);

  const rig = useRef(null);
  const orient = useRef(null);
  // Drawn only once the programs are linked (see "Warm-up" above).
  const compiled = useRef(false);
  const [software] = useState(isSoftwareRenderer);

  // Software rasteriser: the lens studio at the hand-over, when the camera may first be drawn.
  const intro = useAppStore((s) => s.intro);
  useLayoutEffect(() => (software && intro === 'done' ? attachLensEnvironment(gl, lens) : undefined), [software, gl, lens, intro]);

  // GPU: lens studio, programs and textures in the background, after the orbs.
  useEffect(() => {
    compiled.current = software;
    if (software) return undefined;
    let cancelled = false;
    let detach = null;
    let cancelIdle = () => {};
    const idle = () => new Promise((resolve) => (cancelIdle = whenIdle(resolve, 800)));
    (async () => {
      const pmrem = await stagePMREM(gl);
      await waitFor((s) => s.stage === 'ready' || s.stage === 'failed' || s.intro === 'done');
      await idle();
      if (cancelled) return;
      const cleanup = await attachLensEnvironmentAsync(gl, lens, { pmrem, camera });
      if (cancelled) {
        cleanup();
        return;
      }
      detach = cleanup;
      await idle();
      if (cancelled) return;
      for (const m of created) for (const t of [m.map, m.metalnessMap, m.roughnessMap]) if (t) gl.initTexture(t);
      await compileBeforeFirstDraw(gl, rig.current, camera, scene);
      if (cancelled) return;
      compiled.current = true;
      invalidate();
    })();
    return () => {
      cancelled = true;
      cancelIdle();
      detach?.();
      compiled.current = false;
    };
  }, [software, gl, lens, created, camera, scene, invalidate]);

  const live = useRef({
    x: 0,
    y: 0,
    s: 0,
    yaw: -2,
    pitch: -0.1,
    roll: 0,
    light: 0,
    key: '',
    phase: 'hidden', // hidden | handover | turn | live | rest
    frames: 0,
    drawnAt: 0,
    turnAt: 0,
    liveAt: 0,
    // Interaction offset from the rest pose: critically damped springs.
    iy: { x: 0, v: 0 },
    ip: { x: 0, v: 0 },
    engage: 0, // desktop: pointer engagement, eases in after an idle spell
    idleW: 0, // weight of the idle sweep
    sweepT: 0, // idle sweep clock (advances only while it is shown)
  });
  const rects = useRef([]);
  const lit = useRef({});
  const target = useRef({ yaw: 0, pitch: 0 });

  /** Hides the camera and forgets its motion: the next appearance starts with the hand-over again. */
  const hide = useCallback(() => {
    const L = live.current;
    const g = rig.current;
    if (L.phase !== 'hidden') {
      L.phase = 'hidden';
      L.frames = 0;
      L.key = '';
      L.iy.x = L.iy.v = L.ip.x = L.ip.v = 0;
      L.engage = 0;
      L.idleW = 0;
      resetCameraInput();
      setModelState('ready');
    }
    cameraInput.live = false;
    if (g) g.visible = false;
    for (const l of Object.values(lightsRef.current)) if (l) l.intensity = 0;
    report('hidden', 0);
  }, [lightsRef]);

  useEffect(() => {
    // Loaded and mounted. 'drawn' follows once the model is on screen in a slot.
    setModelState('ready');
    cameraInput.requestFrame = () => invalidate();
    if (import.meta.env.DEV) window.__ivCameraDebug = live.current;
    return () => {
      signals.cameraVisible = false;
      cameraInput.live = false;
      cameraInput.requestFrame = null;
      const current = appStore.get().cameraModel;
      if (current === 'ready' || current === 'drawn') appStore.set({ cameraModel: 'idle' });
    };
  }, [invalidate]);

  // Synchronous hide: the moment the anchors go (a route change commits) or the
  // transition panel has covered the page, before the next paint. Deferred to a
  // microtask so it runs after React's commit, not inside it.
  useEffect(() => {
    let queued = false;
    const check = () => {
      if (queued) return;
      queued = true;
      queueMicrotask(() => {
        queued = false;
        const g = rig.current;
        if (!g || cameraAllowed()) return;
        const wasDrawn = g.visible || signals.cameraVisible;
        hide();
        if (wasDrawn) {
          // The canvas keeps its last frame until the next render: redraw now, without the camera.
          signals.cameraVisible = false;
          gl.render(scene, camera);
        }
      });
    };
    const offAnchors = onAnchorsChange(check);
    const offStore = appStore.subscribe(check);
    return () => {
      offAnchors();
      offStore();
    };
  }, [gl, scene, camera, hide]);

  useFrame((state, delta) => {
    const g = rig.current;
    if (!g) return;
    const dt = Math.min(delta, 1 / 20);
    const t = state.clock.elapsedTime;
    const now = performance.now();
    const L = live.current;
    const vh = size.height;
    const { intro: introState, transition, pathname } = appStore.get();

    // Anchors of the current route that are laid out (display:none anchors report an empty box).
    const anchors = [];
    let count = 0;
    for (const a of routeAnchors(pathname)) {
      const r = a.el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      anchors.push(a);
      rects.current[count] = r;
      count += 1;
    }
    rects.current.length = count;

    if (!compiled.current || introState !== 'done' || transition === 'hold' || anchors.length === 0) {
      hide();
      signals.cameraVisible = false;
      return;
    }
    if (L.phase === 'hidden') {
      // Appears at full size behind the still: the still, not a scale-in, carries the entrance.
      L.phase = 'handover';
      L.frames = 0;
    }

    const handover = L.phase === 'handover';
    // The idle sweep fades in after the entrance turn.
    const m = L.phase === 'live' && !reduced ? smoothstep((t - L.liveAt) / MOTION.ramp) : 0;

    const blend = blendAnchors(rects.current, vh * 0.5, vh * 1.7);
    const A = { id: anchors[blend.a].id, options: anchorOptions(anchors[blend.a].options, isMobile), rect: rects.current[blend.a] };
    const B = { id: anchors[blend.b].id, options: anchorOptions(anchors[blend.b].options, isMobile), rect: rects.current[blend.b] };

    // Composition study (development builds only, removed from production):
    // window.__ivCameraOverride = { yaw, pitch, roll, fill, offsetX, offsetY, entrance }
    // replaces the resting pose of the first camera anchor in view.
    if (import.meta.env.DEV) {
      const override = window.__ivCameraOverride;
      if (override && typeof override === 'object') {
        const first = rects.current.findIndex((r) => r.bottom > 0 && r.top < vh);
        const apply = (o) => {
          const next = { ...o };
          for (const k of OVERRIDE_KEYS) if (Number.isFinite(override[k])) next[k] = override[k];
          if (override.entrance && typeof override.entrance === 'object') next.entrance = override.entrance;
          return next;
        };
        if (first === blend.a) A.options = apply(A.options);
        if (first === blend.b) B.options = apply(B.options);
      }
    }

    const distance = camera.position.z;
    const frame = (o, rect) => frameAnchor(o, rectToWorld(rect, size, camera, 0), { distance, fit, mobile: isMobile });
    const fa = frame(A.options, A.rect);
    const fb = blend.b === blend.a ? fa : frame(B.options, B.rect);
    const w = blend.w;
    const lerp = THREE.MathUtils.lerp;
    const ra = restPose(A.options);
    const rb = restPose(B.options);
    const ea = entranceOffset(A.options);
    const eb = entranceOffset(B.options);
    // World yaw = the pose as seen + the view compensation of the slot (cameraRig.viewYaw).
    const restYaw = lerp(ra.yaw + fa.view, rb.yaw + fb.view, w);
    const restPitch = lerp(ra.pitch, rb.pitch, w);
    const restRoll = lerp(ra.roll, rb.roll, w);
    const leadYaw = lerp(ea.yaw, eb.yaw, w);
    const leadPitch = lerp(ea.pitch, eb.pitch, w);
    const track = lerp(A.options.track === false ? 0 : 1, B.options.track === false ? 0 : 1, w);
    const light = lerp(A.options.light ?? 0.25, B.options.light ?? 0.25, w);

    // The camera sits exactly on its slot (no positional lag while scrolling).
    L.x = lerp(fa.x, fb.x, w);
    L.y = lerp(fa.y, fb.y, w);
    L.s = lerp(fa.s, fb.s, w);
    L.key = `${A.id}|${B.id}`;
    L.light = handover ? light : THREE.MathUtils.damp(L.light, light, 2, dt);

    // Entrance: hold the still's pose, then one eased turn into the rest pose.
    let lead = 1;
    if (handover) {
      // DEV only: window.__ivHoldHandover keeps the hand-over pose (still-vs-live comparisons).
      const hold = import.meta.env.DEV && window.__ivHoldHandover === true;
      if (!hold && L.frames >= DRAWN_FRAMES && t - L.drawnAt >= MOTION.entrance.hold && transition !== 'cover') {
        if (reduced) L.phase = 'rest';
        else {
          L.phase = 'turn';
          L.turnAt = t;
        }
      }
    }
    if (L.phase === 'turn') {
      const u = (t - L.turnAt) / MOTION.entrance.seconds;
      lead = 1 - entranceEase(u);
      if (u >= 1) {
        L.phase = 'live';
        L.liveAt = t;
        lead = 0;
      }
    } else if (L.phase === 'live' || L.phase === 'rest') {
      // Reduced motion rests at the still's pose: nothing moves when the still fades.
      lead = L.phase === 'rest' ? 1 : 0;
    }

    // Input: accepted once the still has faded (the hand-over picture must match it).
    const inputOn = !handover;
    const range = interactionRange(isMobile);
    cameraInput.range = range;
    const drag = cameraInput.drag;
    let interacting = false;
    if (!inputOn) {
      L.iy.x = L.iy.v = L.ip.x = L.ip.v = 0;
    } else if (drag.active) {
      // Direct manipulation: the camera is where the finger puts it.
      L.iy.x = drag.yaw;
      L.iy.v = drag.vYaw;
      L.ip.x = drag.pitch;
      L.ip.v = drag.vPitch;
      interacting = true;
    } else if (drag.releasedAt && now - drag.releasedAt < MOTION.returnAfter * 1000) {
      // After a flick: momentum with friction, a soft bounce at the range, then a short hold.
      interacting = true;
      for (const [s, [lo, hi], v] of [
        [L.iy, range.yaw, reduced ? 0 : 1],
        [L.ip, range.pitch, reduced ? 0 : 1],
      ]) {
        if (!v) s.v = 0;
        if (s.x > hi || s.x < lo) springStep(s, clamp(s.x, lo, hi), MOTION.spring.release, dt);
        else {
          s.x += s.v * dt;
          s.v *= Math.exp(-dt / MOTION.drag.friction);
        }
      }
    } else if (drag.releasedAt && reduced) {
      // Reduced motion: the camera stays where the visitor left it.
      interacting = true;
    } else {
      // Desktop: lean toward a fine pointer that has moved recently; otherwise ease back to rest.
      const pointerOn =
        !touch &&
        !isMobile &&
        !reduced &&
        track > 0 &&
        signals.pointer.active &&
        now - signals.pointer.last < MOTION.idleAfter * 1000;
      // Engagement eases in over ~0.1 s when the pointer moves again after an idle spell,
      // so the first turn toward it is quick but not a snap; it stays at 1 while the pointer moves.
      L.engage = THREE.MathUtils.damp(L.engage, pointerOn ? 1 : 0, pointerOn ? 24 : 2, dt);
      let goalYaw = 0;
      let goalPitch = 0;
      if (pointerOn) {
        const plane = planeAt(camera, 0);
        const dir = lookDir
          .set((signals.pointer.x * plane.w) / 2 - L.x, (signals.pointer.y * plane.h) / 2 - L.y, plane.h * 0.55)
          .normalize();
        const yawTo = Math.atan2(-dir.z, dir.x);
        const pitchTo = Math.asin(clamp(dir.y, -1, 1));
        trackOffsets(angleDelta(restYaw, yawTo), pitchTo, target.current);
        goalYaw = target.current.yaw * track * L.engage;
        goalPitch = target.current.pitch * track * L.engage;
        interacting = true;
      }
      // DEV only: window.__ivCameraInteraction = { yaw, pitch } pins the offset (clipping checks).
      const pin = import.meta.env.DEV ? window.__ivCameraInteraction : null;
      if (pin && typeof pin === 'object') {
        goalYaw = pin.yaw ?? 0;
        goalPitch = pin.pitch ?? 0;
        interacting = true;
      }
      const omega = pointerOn || pin ? MOTION.spring.follow : MOTION.spring.rest;
      springStep(L.iy, goalYaw, omega, dt);
      springStep(L.ip, goalPitch, omega, dt);
      if (!pointerOn && !pin && drag.releasedAt && Math.abs(L.iy.x) < 1e-3 && Math.abs(L.ip.x) < 1e-3) drag.releasedAt = 0;
    }
    cameraInput.offset.yaw = L.iy.x;
    cameraInput.offset.pitch = L.ip.x;
    // Full frame rate for the entrance and while the visitor steers (or a flick settles);
    // the idle sweep alone is drawn at the stage's ambient rate (Stage.jsx).
    if (L.phase === 'handover' || L.phase === 'turn' || interacting) wakeStage(300);

    // Idle sweep: only while nobody interacts, faded in after the turn.
    L.idleW = THREE.MathUtils.damp(L.idleW, interacting ? 0 : 1, interacting ? 10 : 0.8, dt);
    const sweepW = L.idleW * m;
    if (sweepW > 0.001) L.sweepT += dt;
    const sweep = touch ? MOTION.sweep.touch : MOTION.sweep.desktop;
    const amount = touch ? 1 : Math.max(track, 0.4);
    let yawOff = Math.sin(L.sweepT * sweep.speed) * sweep.yaw * amount * sweepW;
    let pitchOff = Math.sin(L.sweepT * sweep.speed * 0.83) * sweep.pitch * sweepW;
    if (touch && !reduced && inputOn) {
      // Scroll-responsive turn: eases in as the anchor scrolls up, reverses on the way back.
      const turn = (o, rect) => {
        if (o.scroll === false) return [0, 0];
        const p = scrollProgress(rect, vh);
        return [p * clampTurn(o.scrollYaw ?? SCROLL_TURN.yaw), p * clampTurn(o.scrollPitch ?? SCROLL_TURN.pitch)];
      };
      const sa = turn(A.options, A.rect);
      const sb = blend.b === blend.a ? sa : turn(B.options, B.rect);
      yawOff += lerp(sa[0], sb[0], w);
      pitchOff += lerp(sa[1], sb[1], w);
    }
    L.yaw = restYaw + leadYaw * lead + yawOff + L.iy.x;
    L.pitch = restPitch + leadPitch * lead + pitchOff + L.ip.x;
    L.roll = restRoll + Math.sin(L.sweepT * 0.45) * MOTION.wobble * sweepW;

    // Skip drawing when the camera is entirely off screen (radius 1 around the pivot).
    const plane = planeAt(camera, 0);
    const offscreen = Math.abs(L.y) - L.s > plane.h / 2 + 0.5 || Math.abs(L.x) - L.s > plane.w / 2 + 0.5;
    if (offscreen) {
      g.visible = false;
      signals.cameraVisible = false;
      cameraInput.live = false;
      for (const l of Object.values(lightsRef.current)) if (l) l.intensity = 0;
      report('offscreen', L.iy.x);
      return;
    }
    g.visible = true;
    signals.cameraVisible = true;
    if (handover) {
      L.frames += 1;
      if (L.frames === DRAWN_FRAMES) {
        L.drawnAt = t;
        setModelState('drawn');
      }
    }
    cameraInput.live = L.frames >= DRAWN_FRAMES;
    report('visible', L.iy.x);

    const bob = Math.sin(L.sweepT * 0.8) * L.s * MOTION.bob * sweepW;
    g.position.set(L.x, L.y + bob, 0);
    g.scale.setScalar(Math.max(0.0001, L.s));
    orient.current.rotation.set(L.roll, L.yaw, L.pitch, 'YZX');

    // DEV only: projected bounds of the whole interaction envelope at this placement (CSS px).
    if (import.meta.env.DEV && window.__ivMeasure) {
      const o = A.options;
      const poses = sweepPoses({ yaw: restYaw, pitch: restPitch, roll: restRoll }, fitEnvelope(o, isMobile), [entranceOffset(o)]);
      poses.push({ yaw: L.yaw, pitch: L.pitch, roll: L.roll });
      const b = envelopeBounds(points, poses, { x: L.x, y: L.y, s: L.s, distance });
      const toX = (v) => (v / plane.w + 0.5) * size.width;
      const toY = (v) => (0.5 - v / plane.h) * size.height;
      const current = envelopeBounds(points, [{ yaw: L.yaw, pitch: L.pitch, roll: L.roll }], { x: L.x, y: L.y, s: L.s, distance });
      window.__ivCameraBounds = {
        envelope: { left: toX(b.left), right: toX(b.right), top: toY(b.top), bottom: toY(b.bottom) },
        current: { left: toX(current.left), right: toX(current.right), top: toY(current.top), bottom: toY(current.bottom) },
        slot: { left: A.rect.left, top: A.rect.top, right: A.rect.right, bottom: A.rect.bottom },
        viewport: { width: size.width, height: size.height },
      };
    }

    // Status light: restrained champagne; a slow, shallow pulse once the camera is live.
    led.emissiveIntensity = status.intensity + Math.sin(t * 2.4) * status.pulse * m;
    const p = placeLights(CAMERA_LIGHTS, { x: L.x, y: L.y, s: L.s, light: L.light, a: 1 }, lit.current);
    const { key: keyLight, edge: edgeLight, rim: rimLight, kick: kickLight } = lightsRef.current;
    if (keyLight) {
      keyLight.intensity = p.key.intensity;
      keyLight.position.fromArray(p.key.position);
      keyLight.target.position.fromArray(p.target);
      keyLight.target.updateMatrixWorld();
    }
    if (edgeLight && p.edge) {
      edgeLight.intensity = p.edge.intensity;
      edgeLight.position.fromArray(p.edge.position);
      edgeLight.target.position.fromArray(p.target);
      edgeLight.target.updateMatrixWorld();
    }
    if (rimLight) {
      // Blue rim from below and behind: catches the lower edges, never floods the faces.
      rimLight.intensity = p.rim.intensity;
      rimLight.position.fromArray(p.rim.position);
      rimLight.distance = p.rim.distance;
    }
    if (kickLight) {
      kickLight.intensity = p.kick.intensity;
      kickLight.position.fromArray(p.kick.position);
      kickLight.distance = p.kick.distance;
    }
    // A drag or a flick keeps on-demand loops (reduced motion) rendering until it settles.
    if (interacting && state.frameloop !== 'always') invalidate();
  });

  return (
    <>
      <group ref={rig} visible={false}>
        <group ref={orient}>
          <primitive object={model} />
        </group>
      </group>
    </>
  );
}
