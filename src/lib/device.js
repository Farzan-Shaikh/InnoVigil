// Capability checks used before loading the WebGL stage, and the stage's
// quality and resolution policies.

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

/** True when the probed renderer is a software rasteriser (reachable only with ?webgl=force, i.e. tests). */
export function isSoftwareRenderer() {
  return SOFTWARE_RENDERER.test(rendererName);
}

/** Phones and tablets: the primary pointer is a finger. Touch laptops keep a fine primary pointer. */
export function isHandheld() {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(pointer: coarse)').matches;
}

/**
 * Rendering quality tier: orb geometry detail, environment-map size and
 * antialiasing on weak devices. It does NOT decide resolution (see
 * resolutionPolicy): a phone with a strong GPU but few reported cores must not
 * be drawn at a low pixel ratio.
 *   low   data-saver, ≤ 2 cores, ≤ 2 GB, or a software rasteriser
 *   mid   phones and tablets, ≤ 4 cores or ≤ 4 GB (iOS Safari reports 4 cores
 *         and no deviceMemory, so iPhones land here)
 *   high  everything else
 */
export function deviceTier() {
  if (typeof window === 'undefined') return 'low';
  const cores = navigator.hardwareConcurrency || 4;
  const memory = navigator.deviceMemory; // undefined in Safari and Firefox
  const saveData = navigator.connection?.saveData === true;
  const software = isSoftwareRenderer() && webglOverride() !== 'force';
  if (saveData || software || cores <= 2 || (memory !== undefined && memory <= 2)) return 'low';
  if (isHandheld() || cores <= 4 || (memory !== undefined && memory <= 4)) return 'mid';
  return 'high';
}

const round = (v) => Math.round(v * 100) / 100;

/**
 * Drawing-buffer pixel ratio for the WebGL stage.
 *   target     ratio while the frame rate is healthy: min(dpr, 2.5) on phones and
 *              tablets (min(dpr, 2) on low-tier ones), min(dpr, 2) on desktop
 *   floor      lowest ratio that adaptive declines may reach: 2 on screens of
 *              2.5× and denser, 75 % of the target on other handhelds, 1 on desktop
 *   emergency  used only when a hardware GPU cannot hold ~22 fps at the floor:
 *              1.5 on handhelds. A software rasteriser (tests) never goes below the floor.
 */
export function resolutionPolicy({
  dpr = typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1,
  handheld = isHandheld(),
  tier = deviceTier(),
  software = isSoftwareRenderer(),
} = {}) {
  const cap = handheld ? (tier === 'low' ? 2 : 2.5) : 2;
  const target = Math.min(dpr, cap);
  let floor;
  if (!handheld) floor = Math.min(target, 1);
  else if (dpr >= 2.5) floor = Math.min(target, 2);
  else floor = Math.min(target, Math.max(1, target * 0.75));
  const emergency = software || !handheld ? floor : Math.min(floor, 1.5);
  return { target: round(target), floor: round(floor), emergency: round(emergency) };
}

/**
 * Antialiasing is a context-creation setting. It stays on except for low-tier
 * devices whose buffer is already dense (≥ 2 px per CSS px), where the pixel
 * density hides most stair-stepping and MSAA costs the most.
 */
export function wantsAntialias(tier, target) {
  return tier !== 'low' || target < 2;
}
