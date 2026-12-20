// Renders one pre-rendered still of the supplied camera model for one camera
// slot: the live stage's materials, lights, environment, framing, pose and
// perspective (the stage's full-viewport frustum, cropped to the slot box), so
// the still and the live model's first frames are the same picture.
// Driven by scripts/render-camera-fallback.mjs (window.__job); not part of the
// website bundle.
/* eslint-disable react-refresh/only-export-components -- one-off render harness, never hot-reloaded */
import { Suspense, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import StudioEnvironment from '../../src/three/StudioEnvironment.jsx';
import { CAMERA_LIGHTS, CAMERA_MODEL_URL, attachLensEnvironment, prepareCameraModel } from '../../src/three/cameraModel.js';
import { createFitter } from '../../src/three/framing.js';
import { STAGE, rectToWorld } from '../../src/three/frame.js';
import { anchorOptions, entranceOffset, frameAnchor, placeLights, restPose } from '../../src/three/cameraRig.js';

/**
 * window.__job = {
 *   viewport: { width, height },          reference viewport (CSS px)
 *   rect: { left, top, width, height },   the slot box in that viewport
 *   options,                              the anchor options the slot registers
 *   mobile,                               merge options.mobile (phones, < 768 px)
 *   dpr                                   supersampling factor of the drawing buffer
 * }
 */
const job = window.__job;

/** The stage's camera for the full reference viewport, cropped to the slot. */
function applyStageCamera(camera) {
  const { viewport: v, rect: r } = job;
  camera.fov = STAGE.camera.fov;
  camera.near = STAGE.camera.near;
  camera.far = STAGE.camera.far;
  camera.position.set(...STAGE.camera.position);
  camera.rotation.set(0, 0, 0);
  camera.aspect = v.width / v.height;
  camera.setViewOffset(v.width, v.height, r.left, r.top, r.width, r.height);
  camera.updateProjectionMatrix();
}

function Model() {
  const { scene } = useGLTF(CAMERA_MODEL_URL);
  const gl = useThree((s) => s.gl);
  const camera = useThree((s) => s.camera);
  const { model, points, lens } = useMemo(() => prepareCameraModel(scene, { anisotropy: Math.min(8, gl.capabilities.getMaxAnisotropy()) }), [scene, gl]);
  useLayoutEffect(() => attachLensEnvironment(gl, lens), [gl, lens]);

  // Same placement as src/three/CCTVCamera.jsx in its hand-over phase.
  const at = useMemo(() => {
    const o = anchorOptions(job.options, job.mobile);
    const reference = new THREE.PerspectiveCamera(STAGE.camera.fov, job.viewport.width / job.viewport.height, STAGE.camera.near, STAGE.camera.far);
    reference.position.set(...STAGE.camera.position);
    const w = rectToWorld(job.rect, job.viewport, reference, 0);
    const f = frameAnchor(o, w, { distance: STAGE.camera.position[2], fit: createFitter(points), mobile: Boolean(job.mobile) });
    const rest = restPose(o);
    const lead = entranceOffset(o);
    return { ...f, yaw: rest.yaw + f.view + lead.yaw, pitch: rest.pitch + lead.pitch, roll: rest.roll, light: o.light ?? 0.25, options: o };
  }, [points]);
  const lights = useMemo(() => placeLights(CAMERA_LIGHTS, { x: at.x, y: at.y, s: at.s, light: at.light, a: 1 }), [at]);

  const key = useRef(null);
  const edge = useRef(null);
  useLayoutEffect(() => {
    for (const l of [key.current, edge.current]) {
      if (!l) continue;
      l.target.position.fromArray(lights.target);
      l.target.updateMatrixWorld();
    }
  }, [lights]);

  useFrame(() => applyStageCamera(camera));

  useEffect(() => {
    // A few frames: environment cube compiled, textures uploaded, then the final frame.
    let n = 0;
    const tick = () => {
      n += 1;
      if (n < 6) requestAnimationFrame(tick);
      else
        window.__ready = {
          width: gl.domElement.width,
          height: gl.domElement.height,
          placement: { x: at.x, y: at.y, s: at.s, view: at.view, yaw: at.yaw, pitch: at.pitch, roll: at.roll, light: at.light },
          options: at.options,
        };
    };
    requestAnimationFrame(tick);
  }, [gl, at]);

  return (
    <>
      {/* Lights that travel with the camera (src/three/cameraModel.js CAMERA_LIGHTS, placed by cameraRig.placeLights). */}
      <directionalLight ref={key} position={lights.key.position} intensity={lights.key.intensity} color={CAMERA_LIGHTS.key.color} />
      {lights.edge ? <directionalLight ref={edge} position={lights.edge.position} intensity={lights.edge.intensity} color={CAMERA_LIGHTS.edge.color} /> : null}
      <pointLight
        position={lights.rim.position}
        intensity={lights.rim.intensity}
        distance={lights.rim.distance}
        decay={CAMERA_LIGHTS.rim.decay}
        color={CAMERA_LIGHTS.rim.color}
      />
      <pointLight
        position={lights.kick.position}
        intensity={lights.kick.intensity}
        distance={lights.kick.distance}
        decay={CAMERA_LIGHTS.kick.decay}
        color={CAMERA_LIGHTS.kick.color}
      />
      <group position={[at.x, at.y, 0]} scale={at.s}>
        <group rotation={[at.roll, at.yaw, at.pitch, 'YZX']}>
          <primitive object={model} />
        </group>
      </group>
    </>
  );
}

function App() {
  return (
    <Canvas
      dpr={job.dpr || 2}
      gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true }}
      camera={STAGE.camera}
      onCreated={({ gl, camera }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = STAGE.exposure;
        gl.setClearColor(0x000000, 0);
        applyStageCamera(camera);
      }}
    >
      <StudioEnvironment resolution={256} />
      {/* Stage-wide lights (src/three/Stage.jsx). */}
      <ambientLight intensity={STAGE.ambient} />
      <directionalLight position={STAGE.sun.position} intensity={STAGE.sun.intensity} color={STAGE.sun.color} />
      <Suspense fallback={null}>
        <Model />
      </Suspense>
    </Canvas>
  );
}

createRoot(document.getElementById('root')).render(<App />);
