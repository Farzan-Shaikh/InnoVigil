// WebGL capability probe, run off the main thread (src/lib/device.js probeWebGL).
// Creating the first WebGL context starts the GPU process connection, which took
// ~0.3–0.5 s of main-thread time on a cold start; here it costs the page nothing.
self.onmessage = () => {
  let result = { ok: false, renderer: '' };
  try {
    const canvas = new OffscreenCanvas(1, 1);
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (gl) {
      const info = gl.getExtension('WEBGL_debug_renderer_info');
      result = { ok: true, renderer: String(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)) };
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    }
  } catch {
    // No WebGL in workers here: the page probes on the main thread instead.
  }
  self.postMessage(result);
};
