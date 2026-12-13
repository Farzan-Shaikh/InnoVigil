// Renders the supplied camera model with the live stage's materials, lights and
// studio environment, for the static (no-WebGL) fallback still. Driven by
// scripts/render-camera-fallback.mjs; not part of the website bundle.
/* eslint-disable react-refresh/only-export-components -- one-off render harness, never hot-reloaded */
import { Suspense, useEffect, useMemo } from 'react';
import { createRoot } from 'react-dom/client';
import { Canvas, useThree } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import StudioEnvironment from '../../src/three/StudioEnvironment.jsx';
import { CAMERA_LIGHTS, CAMERA_MODEL_URL, FALLBACK_POSE, prepareCameraModel } from '../../src/three/cameraModel.js';

// Model radius in world units, and the hero anchor's `light` option (rim strength).
const S = 0.94;
const HERO_LIGHT = 0.2;
// Render at 2× the CSS size; the script downsamples (supersampling).
const params = new URLSearchParams(window.location.search);
const DPR = Number(params.get('dpr')) || 2;

function Model() {
  const { scene } = useGLTF(CAMERA_MODEL_URL);
  const gl = useThree((s) => s.gl);
  // The status light keeps the finish's resting intensity (set in treatMaterials).
  const { model } = useMemo(() => prepareCameraModel(scene, { anisotropy: Math.min(8, gl.capabilities.getMaxAnisotropy()) }), [scene, gl]);
  useEffect(() => {
    // A few frames: environment cube compiled, textures uploaded, then the final frame.
    let n = 0;
    const tick = () => {
      n += 1;
      if (n < 5) requestAnimationFrame(tick);
      else window.__ready = { width: gl.domElement.width, height: gl.domElement.height };
    };
    requestAnimationFrame(tick);
  }, [gl]);
  return (
    <group rotation={[FALLBACK_POSE.roll, FALLBACK_POSE.yaw, FALLBACK_POSE.pitch, 'YZX']} scale={S}>
      <primitive object={model} />
    </group>
  );
}

const at = (offset) => offset.map((v) => v * S);

function App() {
  const { key, rim, kick } = CAMERA_LIGHTS;
  return (
    <Canvas
      dpr={DPR}
      gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true }}
      // A long lens like the live stage's (camera at z = 20 with the model ~2 units across).
      camera={{ fov: 18, position: [0, 0, 6.7] }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.05;
        gl.setClearColor(0x000000, 0);
      }}
    >
      <StudioEnvironment resolution={256} />
      {/* Stage-wide lights (src/three/Stage.jsx). */}
      <ambientLight intensity={0.12} />
      <directionalLight position={[6, 8, 6]} intensity={0.6} color="#ffffff" />
      {/* Lights that travel with the camera (src/three/cameraModel.js CAMERA_LIGHTS). */}
      <directionalLight position={at(key.offset)} intensity={key.intensity} color={key.color} />
      <pointLight
        position={at(rim.offset)}
        intensity={(rim.base + HERO_LIGHT * rim.perLight) * S * S}
        distance={rim.distance * S}
        decay={rim.decay}
        color={rim.color}
      />
      <pointLight position={at(kick.offset)} intensity={kick.intensity * S * S} distance={kick.distance * S} decay={kick.decay} color={kick.color} />
      <Suspense fallback={null}>
        <Model />
      </Suspense>
    </Canvas>
  );
}

createRoot(document.getElementById('root')).render(<App />);
