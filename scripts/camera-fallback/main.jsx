// Renders the supplied camera model with the live stage's materials and studio
// environment, for the static (no-WebGL) fallback still. Driven by
// scripts/render-camera-fallback.mjs; not part of the website bundle.
/* eslint-disable react-refresh/only-export-components -- one-off render harness, never hot-reloaded */
import { Suspense, useEffect, useMemo } from 'react';
import { createRoot } from 'react-dom/client';
import { Canvas, useThree } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import StudioEnvironment from '../../src/three/StudioEnvironment.jsx';
import { CAMERA_MODEL_URL, FALLBACK_POSE, prepareCameraModel } from '../../src/three/cameraModel.js';
import { colors } from '../../src/design/tokens.js';

function Model() {
  const { scene } = useGLTF(CAMERA_MODEL_URL);
  const { model } = useMemo(() => prepareCameraModel(scene), [scene]);
  const gl = useThree((s) => s.gl);
  useEffect(() => {
    // Two frames: environment cube compiled, then the final frame.
    let n = 0;
    const tick = () => {
      n += 1;
      if (n < 4) requestAnimationFrame(tick);
      else window.__ready = { width: gl.domElement.width, height: gl.domElement.height };
    };
    requestAnimationFrame(tick);
  }, [gl]);
  return (
    <group rotation={[FALLBACK_POSE.roll, FALLBACK_POSE.yaw, FALLBACK_POSE.pitch, 'YZX']} scale={0.94}>
      <primitive object={model} />
    </group>
  );
}

function App() {
  return (
    <Canvas
      dpr={1}
      gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true }}
      camera={{ fov: 30, position: [0, 0, 4.1] }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.05;
        gl.setClearColor(0x000000, 0);
      }}
    >
      <StudioEnvironment resolution={256} />
      <ambientLight intensity={0.12} />
      <directionalLight position={[-2.5, 3.5, 5]} intensity={3.2} color="#f3efe8" />
      <pointLight position={[0.3, -1.35, -0.9]} intensity={2.2} distance={3.2} decay={1.4} color={colors.blue500} />
      <Suspense fallback={null}>
        <Model />
      </Suspense>
    </Canvas>
  );
}

createRoot(document.getElementById('root')).render(<App />);
