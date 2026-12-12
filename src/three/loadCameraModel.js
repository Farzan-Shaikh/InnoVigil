import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { CAMERA_MODEL_URL } from './assets.js';

/*
 * Loads the supplied GLB once per page load, outside React rendering. A
 * failed download is an expected condition (offline, blocked, missing file):
 * it resolves the stage to "no live camera" without throwing through the
 * renderer, which would report it as an uncaught error.
 */

let pending = null;

export function loadCameraModel() {
  if (!pending) {
    pending = new GLTFLoader().loadAsync(CAMERA_MODEL_URL).catch((error) => {
      pending = null; // allow a later retry (e.g. after reconnecting)
      throw error;
    });
  }
  return pending;
}
