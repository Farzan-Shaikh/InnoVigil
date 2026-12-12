import { Component, useEffect, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { PerformanceMonitor } from '@react-three/drei';
import * as THREE from 'three';
import { appStore } from '../lib/store.js';
import { deviceTier } from '../lib/device.js';
import { prefersReducedMotion } from '../hooks/useReducedMotion.js';
import StudioEnvironment from './StudioEnvironment.jsx';
import Orbs from './Orbs.jsx';
import CCTVCamera from './CCTVCamera.jsx';
import { loadCameraModel } from './loadCameraModel.js';
import Emblem3D from './Emblem3D.jsx';
import { installSignalListeners, sampleLayout, signals } from './stageSignals.js';

/*
 * The single shared WebGL context. Fixed behind all content, never receives
 * pointer events. Pauses its frame loop when an opaque section covers the
 * viewport and reports readiness / failure to the app store.
 */

/*
 * Frame-loop policy:
 *   paused   an opaque (ink) section fills the viewport → no rendering
 *   frosted  a frosted light section fills the viewport → ~15 fps, the orbs are
 *            only seen as soft shapes through a 42 px blur
 *   still    reduced motion → render on demand, in short bursts after scroll,
 *            resize or route changes so objects settle into their anchors
 *   live     otherwise → every display frame
 */
function StageController({ reduced }) {
  const setFrameloop = useThree((s) => s.setFrameloop);
  const invalidate = useThree((s) => s.invalidate);
  const frames = useRef(0);
  const burst = useRef(0);
  const lastY = useRef(typeof window !== 'undefined' ? window.scrollY : 0);

  useEffect(() => {
    installSignalListeners();
    let raf = 0;
    let mode = '';
    let throttle = 0;
    const apply = (next) => {
      if (next === mode) return;
      mode = next;
      window.clearInterval(throttle);
      throttle = 0;
      if (next === 'paused') setFrameloop('never');
      else if (next === 'live') setFrameloop('always');
      else {
        setFrameloop('demand');
        if (next === 'frosted') throttle = window.setInterval(() => invalidate(), 66);
      }
    };
    const update = () => {
      raf = 0;
      sampleLayout();
      if (signals.covered) apply('paused');
      else if (signals.frosted) apply('frosted');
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
  }, [setFrameloop, invalidate, reduced]);

  useFrame(() => {
    const y = window.scrollY;
    const v = y - lastY.current;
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
 * Loads the supplied GLB and mounts the camera rig. A failed download marks
 * the model as failed (the DOM slot keeps showing the pre-rendered still) and
 * leaves the rest of the stage running.
 */
function CameraModel({ isMobile, reduced }) {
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
      <CCTVCamera gltf={gltf} isMobile={isMobile} reduced={reduced} />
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
  const [isMobile, setIsMobile] = useState(() => window.matchMedia('(max-width: 767px)').matches);
  const [reduced] = useState(prefersReducedMotion);
  const maxDpr = tier === 'high' ? 1.75 : tier === 'mid' ? 1.4 : 1.15;
  const [dpr, setDpr] = useState(Math.min(window.devicePixelRatio || 1, maxDpr));

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const onChange = () => setIsMobile(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return (
    <div
      aria-hidden="true"
      data-stage="webgl"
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
        gl={{ antialias: tier !== 'low', alpha: true, powerPreference: 'default', stencil: false }}
        camera={{ fov: 30, position: [0, 0, 20], near: 0.1, far: 80 }}
        style={{ pointerEvents: 'none' }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.05;
          gl.setClearColor(0x000000, 0);
        }}
      >
        <PerformanceMonitor
          onDecline={() => setDpr((d) => Math.max(0.85, d - 0.25))}
          onIncline={() => setDpr((d) => Math.min(maxDpr, d + 0.15))}
          flipflops={3}
        />
        <StageController reduced={reduced} />
        <ContextGuard />
        <StudioEnvironment resolution={tier === 'high' ? 256 : 128} />
        <ambientLight intensity={0.12} />
        <directionalLight position={[6, 8, 6]} intensity={0.6} color="#ffffff" />
        <Orbs isMobile={isMobile} tier={tier} reduced={reduced} />
        <CameraModel isMobile={isMobile} reduced={reduced} />
        <Emblem3D reduced={reduced} />
      </Canvas>
    </div>
  );
}
