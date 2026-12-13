import { Component, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { appStore } from '../lib/store.js';
import { deviceTier, isHandheld, resolutionPolicy, wantsAntialias } from '../lib/device.js';
import { prefersReducedMotion } from '../hooks/useReducedMotion.js';
import StudioEnvironment from './StudioEnvironment.jsx';
import Orbs from './Orbs.jsx';
import CCTVCamera from './CCTVCamera.jsx';
import { loadCameraModel } from './loadCameraModel.js';
import Emblem3D from './Emblem3D.jsx';
import { createDprGovernor } from './adaptiveDpr.js';
import { anchorsNeedFrames, installSignalListeners, sampleLayout, signals } from './stageSignals.js';

/*
 * The single shared WebGL context. Fixed behind all content, never receives
 * pointer events. Pauses its frame loop when an opaque section covers the
 * viewport or nothing is left to draw, and reports readiness / failure to the
 * app store.
 *
 * Quality and resolution are separate decisions (src/lib/device.js):
 *   deviceTier()        orb detail, environment-map size, antialiasing on weak devices
 *   resolutionPolicy()  drawing-buffer ratio: target, floor and emergency values;
 *                       AdaptiveResolution moves between them from live frame times
 * Diagnostics on the host element: data-dpr, data-dpr-target, data-dpr-floor,
 * data-tier, data-loop.
 */

/*
 * Frame-loop policy:
 *   paused   an opaque (ink) section fills the viewport → no rendering
 *   idle     nothing to draw: orb preset 'off' and the orbs have faded, no camera
 *            or emblem anchor near the viewport → no rendering until one returns
 *   frosted  a frosted light section fills the viewport → ~15 fps, the orbs are
 *            only seen as soft shapes through a 42 px blur
 *   still    reduced motion → render on demand, in short bursts after scroll,
 *            resize or route changes so objects settle into their anchors
 *   live     otherwise → every display frame
 */
const IDLE_AFTER_MS = 1200; // lets fades finish before the loop stops

function StageController({ reduced, hostRef }) {
  const setLoop = useThree((s) => s.setFrameloop);
  const clock = useThree((s) => s.clock);
  const invalidate = useThree((s) => s.invalidate);
  const frames = useRef(0);
  const burst = useRef(0);
  const lastY = useRef(typeof window !== 'undefined' ? window.scrollY : 0);
  const lastAt = useRef(0);

  useEffect(() => {
    installSignalListeners();
    let raf = 0;
    let mode = '';
    let throttle = 0;
    let quietSince = 0;
    // R3F restarts its clock at 0 on every frame-loop change. Animations read
    // clock.elapsedTime (sweeps, floats, the emblem's entrance), so keep it
    // continuous: motion resumes where it paused instead of jumping.
    const setFrameloop = (loop) => {
      const elapsed = clock.elapsedTime;
      setLoop(loop);
      clock.elapsedTime = elapsed;
    };
    const apply = (next) => {
      if (next === mode) return;
      mode = next;
      signals.loop = next;
      if (hostRef.current) hostRef.current.dataset.loop = next;
      window.clearInterval(throttle);
      throttle = 0;
      if (next === 'paused' || next === 'idle') setFrameloop('never');
      else if (next === 'live') setFrameloop('always');
      else {
        setFrameloop('demand');
        if (next === 'frosted') throttle = window.setInterval(() => invalidate(), 66);
      }
    };
    const update = () => {
      raf = 0;
      sampleLayout();
      if (signals.covered) {
        quietSince = 0;
        apply('paused');
        return;
      }
      // Idle once the orbs are gone and no anchored object is near the viewport.
      const quiet = frames.current >= 4 && signals.orbPreset === 'off' && signals.orbsHidden && !signals.cameraVisible && !anchorsNeedFrames();
      if (quiet) {
        const now = performance.now();
        if (!quietSince) quietSince = now;
        if (mode === 'idle' || now - quietSince >= IDLE_AFTER_MS) {
          apply('idle');
          return;
        }
      } else quietSince = 0;
      if (signals.frosted) apply('frosted');
      else if (reduced) {
        apply('still');
        burst.current = 45;
        invalidate();
      } else apply('live');
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    // Route changes swap sections without scrolling.
    const unsubscribe = appStore.subscribe(schedule);
    const interval = window.setInterval(schedule, 700);
    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      unsubscribe();
      window.clearInterval(interval);
      window.clearInterval(throttle);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [setLoop, clock, invalidate, reduced, hostRef]);

  useFrame(() => {
    const y = window.scrollY;
    const now = performance.now();
    // After a pause the page may have scrolled far: that is not velocity.
    const v = now - lastAt.current > 250 ? 0 : y - lastY.current;
    lastAt.current = now;
    lastY.current = y;
    signals.scrollY = y;
    signals.scrollVelocity += (v - signals.scrollVelocity) * 0.12;
    frames.current += 1;
    // Two rendered frames: environment map compiled and orbs on screen.
    if (frames.current === 3 && appStore.get().stage !== 'ready') appStore.set({ stage: 'ready' });
    if (frames.current < 4 || burst.current > 0) {
      burst.current = Math.max(0, burst.current - 1);
      invalidate();
    }
  });

  return null;
}

/**
 * Adapts the drawing-buffer ratio to the measured frame rate, sampling only
 * frames rendered in 'live' mode (throttled, on-demand and paused frames are
 * intentional and say nothing about the GPU).
 */
function AdaptiveResolution({ policy, onChange }) {
  const governor = useMemo(() => createDprGovernor(policy), [policy]);
  const last = useRef(0);
  const wasLive = useRef(false);
  useFrame(() => {
    const now = performance.now();
    if (signals.loop !== 'live') {
      wasLive.current = false;
      last.current = 0;
      return;
    }
    if (!wasLive.current) {
      wasLive.current = true;
      governor.reset();
    }
    if (last.current) {
      const next = governor.sample(now - last.current);
      if (next !== null) onChange(next);
    }
    last.current = now;
  });
  return null;
}

/**
 * Loads the supplied GLB and mounts the camera rig. A failed download marks
 * the model as failed (the DOM slot keeps showing the pre-rendered still) and
 * leaves the rest of the stage running.
 */
function CameraModel({ isMobile, touch, reduced }) {
  const [gltf, setGltf] = useState(null);
  useEffect(() => {
    let cancelled = false;
    loadCameraModel().then(
      (result) => !cancelled && setGltf(result),
      (error) => {
        if (cancelled) return;
        console.warn('[stage] camera model unavailable, showing the still image.', error);
        appStore.set({ cameraModel: 'failed' });
      },
    );
    return () => {
      cancelled = true;
    };
  }, []);
  if (!gltf) return null;
  return (
    <CameraBoundary>
      <CCTVCamera gltf={gltf} isMobile={isMobile} touch={touch} reduced={reduced} />
    </CameraBoundary>
  );
}

/** Safety net: an error while preparing or rendering the model is contained to the camera. */
class CameraBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { failed: false };
  }
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error) {
    console.warn('[stage] camera model unavailable, showing the still image.', error);
    appStore.set({ cameraModel: 'failed' });
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

function ContextGuard() {
  const gl = useThree((s) => s.gl);
  useEffect(() => {
    const canvas = gl.domElement;
    const lost = (e) => {
      e.preventDefault();
      appStore.set({ stage: 'failed' });
    };
    canvas.addEventListener('webglcontextlost', lost);
    return () => canvas.removeEventListener('webglcontextlost', lost);
  }, [gl]);
  return null;
}

export default function Stage() {
  const [tier] = useState(deviceTier);
  const [touch] = useState(isHandheld);
  const [isMobile, setIsMobile] = useState(() => window.matchMedia('(max-width: 767px)').matches);
  const [reduced] = useState(prefersReducedMotion);
  const [policy, setPolicy] = useState(() => resolutionPolicy({ tier, handheld: touch }));
  const [dpr, setDpr] = useState(policy.target);
  // Context attribute: fixed for the life of the canvas.
  const [antialias] = useState(() => wantsAntialias(tier, policy.target));
  const host = useRef(null);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const onChange = () => setIsMobile(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Browser zoom or a move to another display changes devicePixelRatio.
  useEffect(() => {
    let current = window.devicePixelRatio;
    const onResize = () => {
      if (window.devicePixelRatio === current) return;
      current = window.devicePixelRatio;
      const next = resolutionPolicy({ tier, handheld: touch });
      setPolicy(next);
      setDpr(next.target);
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [tier, touch]);

  return (
    <div
      ref={host}
      aria-hidden="true"
      data-stage="webgl"
      data-tier={tier}
      data-dpr={dpr}
      data-dpr-target={policy.target}
      data-dpr-floor={policy.floor}
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100%',
        height: '100lvh',
        zIndex: 0,
        pointerEvents: 'none',
      }}
    >
      <Canvas
        dpr={dpr}
        // 'default' lets dual-GPU laptops stay on the integrated GPU for ambient visuals.
        gl={{ antialias, alpha: true, powerPreference: 'default', stencil: false }}
        camera={{ fov: 30, position: [0, 0, 20], near: 0.1, far: 80 }}
        style={{ pointerEvents: 'none' }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.05;
          gl.setClearColor(0x000000, 0);
        }}
      >
        <AdaptiveResolution policy={policy} onChange={setDpr} />
        <StageController reduced={reduced} hostRef={host} />
        <ContextGuard />
        <StudioEnvironment resolution={tier === 'low' ? 128 : 256} />
        <ambientLight intensity={0.12} />
        <directionalLight position={[6, 8, 6]} intensity={0.6} color="#ffffff" />
        <Orbs isMobile={isMobile} tier={tier} reduced={reduced} />
        <CameraModel isMobile={isMobile} touch={touch} reduced={reduced} />
        <Emblem3D reduced={reduced} />
      </Canvas>
    </div>
  );
}
