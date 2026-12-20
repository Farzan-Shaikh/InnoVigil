import * as THREE from 'three';

/*
 * Shader warm-up for the shared stage.
 *
 * The first draw of a material links its shader program, and three.js waits for
 * the link on the main thread. On the Direct3D-backed WebGL of Windows laptops a
 * MeshPhysicalMaterial took 0.13–0.31 s per program and the PMREM filters
 * ~0.25 s in total (measured during the startup with Chrome on an AMD laptop
 * GPU, .research/final-round/gl-stalls.mjs), so the binary digits of the
 * startup sequence froze. renderer.compileAsync() starts the compilation and,
 * where the GPU has KHR_parallel_shader_compile (current Chrome, Edge, Firefox
 * and Safari on desktop and mobile), lets the driver finish it in the
 * background: the promise resolves once the programs are linked, and the first
 * draw after that does not wait. Without the extension (software renderers) it
 * resolves at once and the first draw compiles as before.
 *
 * The object must already be in its scene (it may be invisible): the scene's
 * lights and environment decide which program a material needs. For the same
 * reason the stage mounts every light at the start (CCTVCamera.jsx, CameraLights).
 */

let offscreen = null;

/**
 * Compiles `object`'s materials in the background and resolves once they are linked
 * (or after `timeout` ms: the first draw then compiles as it would have anyway).
 * `offscreen: true` compiles the programs used when drawing into a render target
 * (PMREM faces: linear output, no tone mapping) instead of the canvas.
 */
export function compileBeforeFirstDraw(gl, object, camera, scene = null, { offscreen: toTarget = false, timeout = 4000 } = {}) {
  if (!object || typeof gl?.compileAsync !== 'function') return Promise.resolve();
  // Without the extension nothing links in the background: the first draw compiles as before.
  if (gl.extensions?.has?.('KHR_parallel_shader_compile') === false) return Promise.resolve();
  let pending;
  try {
    if (toTarget) {
      if (!offscreen) offscreen = new THREE.WebGLRenderTarget(1, 1);
      const previous = gl.getRenderTarget();
      gl.setRenderTarget(offscreen);
      try {
        // compileAsync() picks the programs synchronously, then waits.
        pending = gl.compileAsync(object, camera, scene);
      } finally {
        gl.setRenderTarget(previous);
      }
    } else pending = gl.compileAsync(object, camera, scene);
  } catch {
    return Promise.resolve();
  }
  let timer = 0;
  return Promise.race([pending.catch(() => undefined), new Promise((resolve) => (timer = setTimeout(resolve, timeout)))]).then(() => {
    clearTimeout(timer);
  });
}

const noop = () => {};

/**
 * Creates the PMREM filter materials (cube-map copy, blur, GGX and integration)
 * and links their programs in the background. three.js creates them on first use
 * and links them at the first draw on the main thread; a dry run with drawing
 * switched off creates them without drawing. If three.js renames these internals
 * the warm-up is skipped and the first use compiles as before.
 */
async function warmPMREM(gl, generator) {
  const render = gl.render;
  gl.render = noop;
  try {
    generator.fromScene(new THREE.Scene(), 0.01).dispose();
  } finally {
    gl.render = render;
  }
  const previous = gl.getRenderTarget();
  if (!offscreen) offscreen = new THREE.WebGLRenderTarget(1, 1);
  gl.setRenderTarget(offscreen);
  try {
    generator.compileCubemapShader?.();
  } finally {
    gl.setRenderTarget(previous);
  }
  const materials = [generator._cubemapMaterial, generator._blurMaterial, generator._ggxMaterial, generator._integrationMaterial].filter(
    (m) => m?.isShaderMaterial,
  );
  if (materials.length === 0) return;
  const geometry = new THREE.BoxGeometry();
  const group = new THREE.Group();
  for (const m of materials) group.add(new THREE.Mesh(geometry, m));
  try {
    await compileBeforeFirstDraw(gl, group, new THREE.PerspectiveCamera(), null, { offscreen: true });
  } finally {
    geometry.dispose();
  }
}

const pmrems = new WeakMap();

/**
 * The stage's PMREM generator (crest and lens reflections), with its filter
 * programs linked in the background. One per renderer, kept for the stage's
 * life: while it exists its programs stay in three.js's program cache, so the
 * conversion of the stage environment (three.js's own generator, same shaders)
 * reuses them as well. Resolves to the generator; never rejects.
 */
export function stagePMREM(gl) {
  let entry = pmrems.get(gl);
  if (!entry) {
    const generator = new THREE.PMREMGenerator(gl);
    entry = {
      generator,
      ready: warmPMREM(gl, generator).then(
        () => generator,
        () => generator,
      ),
    };
    pmrems.set(gl, entry);
  }
  return entry.ready;
}

/** Frees the stage's PMREM generator (stage unmount). */
export function releaseStagePMREM(gl) {
  const entry = pmrems.get(gl);
  if (!entry) return;
  pmrems.delete(gl);
  entry.ready.then((generator) => generator.dispose());
  offscreen?.dispose();
  offscreen = null;
}

/** Runs `fn` when the main thread is idle (or after `timeout` ms at the latest). Returns the cancel function. */
export function whenIdle(fn, timeout = 500) {
  if (typeof window === 'undefined') return () => {};
  if (window.requestIdleCallback) {
    const id = window.requestIdleCallback(() => fn(), { timeout });
    return () => window.cancelIdleCallback(id);
  }
  const id = window.setTimeout(fn, 50);
  return () => window.clearTimeout(id);
}
