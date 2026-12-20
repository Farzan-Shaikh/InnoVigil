import { Component, lazy, Suspense, useEffect, useState } from 'react';
import { appStore, useAppStore } from '../lib/store.js';
import { probeWebGL } from '../lib/device.js';
import StaticStage from './StaticStage.jsx';
import { CAMERA_MODEL_URL } from './assets.js';

const loadStage = () => import('./Stage.jsx');
const Stage = lazy(loadStage);

class StageBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { failed: false };
  }
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error) {
    console.warn('[stage] WebGL stage failed, using static fallback.', error);
    appStore.set({ stage: 'failed' });
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/** Starts the model download in parallel with the stage chunk (WebGL devices only). */
function preloadModel() {
  if (document.head.querySelector(`link[data-preload="camera-model"]`)) return;
  const link = document.createElement('link');
  link.rel = 'preload';
  link.as = 'fetch';
  link.type = 'model/gltf-binary';
  link.crossOrigin = 'anonymous';
  link.href = CAMERA_MODEL_URL;
  link.dataset.preload = 'camera-model';
  document.head.appendChild(link);
}

/**
 * Mounts the shared WebGL stage when the browser has hardware WebGL, otherwise
 * (or after any failure) the lightweight static stage. The capability probe
 * runs after the first paint, in a worker where possible (src/lib/device.js
 * probeWebGL), so it never delays text or the startup animation, and the stage
 * chunk and camera model are only requested when they will be used.
 */
export default function StageHost() {
  const [supported, setSupported] = useState(null); // null until probed
  const status = useAppStore((s) => s.stage);

  useEffect(() => {
    let cancelled = false;
    const id = setTimeout(() => {
      probeWebGL().then((ok) => {
        if (cancelled) return;
        if (ok) {
          preloadModel();
          loadStage();
        }
        appStore.set({ stage: ok ? 'loading' : 'unsupported' });
        setSupported(ok);
      });
    }, 0);
    return () => {
      cancelled = true;
      clearTimeout(id);
    };
  }, []);

  const staticMode = supported === false || status === 'failed';
  useEffect(() => {
    if (staticMode) document.documentElement.dataset.stageMode = 'static';
    else delete document.documentElement.dataset.stageMode;
  }, [staticMode]);

  if (supported === null) return null;
  if (staticMode) return <StaticStage />;
  return (
    <StageBoundary>
      <Suspense fallback={null}>
        <Stage />
      </Suspense>
    </StageBoundary>
  );
}
