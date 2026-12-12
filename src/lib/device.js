// Capability checks used before loading the WebGL stage.

let webglResult = null;
let rendererName = '';

const SOFTWARE_RENDERER = /swiftshader|llvmpipe|softpipe|software|basic render|microsoft basic/i;

function webglOverride() {
  const param = new URLSearchParams(window.location.search).get('webgl');
  return document.documentElement.dataset.webgl || param || '';
}

/**
 * True when a hardware-accelerated WebGL2 (or WebGL1) context can be created.
 * Software rasterisers (SwiftShader, llvmpipe) report false: the full stage
 * would make scrolling sluggish there, so they get the static stage instead.
 * Test hooks: ?webgl=off forces the fallback, ?webgl=force allows software GL.
 */
export function hasWebGL() {
  if (webglResult !== null) return webglResult;
  if (typeof document === 'undefined') return false;
  const override = webglOverride();
  if (override === 'off') {
    webglResult = false;
    return false;
  }
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (gl) {
      const info = gl.getExtension('WEBGL_debug_renderer_info');
      rendererName = String(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
    }
    webglResult = Boolean(gl) && (override === 'force' || !SOFTWARE_RENDERER.test(rendererName));
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
  } catch {
    webglResult = false;
  }
  return webglResult;
}


/**
 * Coarse rendering tier. 'low' for small touch devices, few cores or
 * data-saver; 'high' otherwise. Used to choose geometry detail and DPR.
 */
export function deviceTier() {
  if (typeof window === 'undefined') return 'low';
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  const small = Math.min(window.innerWidth, window.innerHeight) < 600;
  const cores = navigator.hardwareConcurrency || 4;
  const memory = navigator.deviceMemory || 8;
  const saveData = navigator.connection?.saveData === true;
  const software = SOFTWARE_RENDERER.test(rendererName) && webglOverride() !== 'force';
  if (saveData || cores <= 4 || memory <= 4 || software) return 'low';
  if (coarse && small) return 'mid';
  return 'high';
}

