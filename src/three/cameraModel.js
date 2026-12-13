import * as THREE from 'three';
import { colors, materials } from '../design/tokens.js';

/*
 * Shared preparation of the supplied CCTV model, used by the live stage
 * (CCTVCamera.jsx) and by the static fallback renderer
 * (scripts/render-camera-fallback.mjs), so both show the same treatment.
 * The GLB file itself is never modified; see docs/MODEL_NOTES.md.
 */

export { CAMERA_MODEL_URL } from './assets.js';

/** Resting pose used by the fallback still (matches the desktop hero anchor). */
export const FALLBACK_POSE = { yaw: -2.55, pitch: -0.16, roll: 0 };

/*
 * Material finishes, keyed by role. The GLB names its materials
 * Material.001 (sun hood and wall plate), .002 (body and arm), .003 (status
 * LED), .004 (lens bezel) and .005 (textured lens glass).
 *
 * The model is flat-faced low poly, so a fully metallic surface mirrors one
 * direction of the dark studio and reads as flat black. Moderate metalness
 * keeps a diffuse share that picks up the key light on every facet, while the
 * clearcoat carries the studio highlights (and the environment's gold strip).
 */
export const CAMERA_FINISHES = {
  // Phase 1: gunmetal hood, titanium body, dark chrome bezel. The status light
  // uses the Phase 2 champagne instead of the Phase 1 red.
  graphite: {
    housing: { color: '#41454b', metalness: 0.55, roughness: 0.4, clearcoat: 0.8, clearcoatRoughness: 0.16, envMapIntensity: 1.5 },
    body: { color: '#a9adb2', metalness: 0.62, roughness: 0.36, clearcoat: 0.45, clearcoatRoughness: 0.24, envMapIntensity: 1.3 },
    bezel: { color: '#0d0e10', metalness: 1, roughness: 0.16, envMapIntensity: 1.4 },
    lens: { roughness: 0.08, envMapIntensity: 1.8 },
    status: { color: materials.cameraStatus, body: materials.cameraStatus, intensity: 1.2, pulse: 0.45 },
  },
  // Phase 2 corporate: deep metallic blue hood and wall plate (lacquered),
  // brushed titanium body and arm, dark optical-black bezel, dark lens glass and
  // a restrained champagne status light. Not gold-plated, not mirror chrome.
  corporate: {
    housing: { color: materials.cameraHousing, metalness: 0.5, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.1, envMapIntensity: 1.7 },
    body: { color: materials.cameraBody, metalness: 0.66, roughness: 0.32, clearcoat: 0.3, clearcoatRoughness: 0.3, envMapIntensity: 1.35 },
    bezel: { color: materials.cameraBezel, metalness: 0.85, roughness: 0.26, clearcoat: 0.4, clearcoatRoughness: 0.2, envMapIntensity: 1.1 },
    lens: { roughness: 0.05, envMapIntensity: 1.5 },
    status: { color: materials.cameraStatus, body: '#4a3a16', intensity: 0.42, pulse: 0.12 },
  },
};

/** The finish in use. Set to 'graphite' to restore the Phase 1 look. */
export const CAMERA_FINISH = 'corporate';

/*
 * Lights that travel with the camera (offsets are multiples of the model's
 * world scale, relative to its pivot). Shared with the fallback renderer.
 *   key   warm-white key from the upper left front
 *   rim   cool royal-blue rim from below and behind (Phase 1: industrial red);
 *         strength = base + perLight × the anchor's `light` option
 *   kick  faint warm gold edge from the upper right, behind, so the gold
 *         accents read without gilding the metal
 */
export const CAMERA_LIGHTS = {
  key: { color: '#fff0dc', intensity: 3.1, offset: [-2.5, 3.5, 5] },
  // Short ranges keep both point lights on the camera: at the Phase 1 range they
  // left a glowing dot on the orbs behind it.
  rim: { color: colors.blue500, base: 1.1, perLight: 10, offset: [0.3, -1.1, -0.75], distance: 1.3, decay: 2 },
  kick: { color: colors.gold300, intensity: 0.8, offset: [1.8, 1.1, -1.4], distance: 2.1, decay: 2 },
};

function physical(name, spec, side) {
  return new THREE.MeshPhysicalMaterial({
    name,
    color: new THREE.Color(spec.color),
    metalness: spec.metalness,
    roughness: spec.roughness,
    clearcoat: spec.clearcoat ?? 0,
    clearcoatRoughness: spec.clearcoatRoughness ?? 0,
    envMapIntensity: spec.envMapIntensity ?? 1,
    side,
  });
}

/**
 * Runtime material treatment, keyed by the material names in the GLB.
 * @param {THREE.Object3D} root
 * @param {{ finish?: keyof CAMERA_FINISHES, anisotropy?: number }} [options]
 *   anisotropy: texture filtering for the lens texture (renderer maximum, capped by the caller)
 */
export function treatMaterials(root, { finish = CAMERA_FINISH, anisotropy = 1 } = {}) {
  const f = CAMERA_FINISHES[finish] || CAMERA_FINISHES.corporate;
  const housing = physical(`iv-${finish}-housing`, f.housing, THREE.DoubleSide);
  const body = physical(`iv-${finish}-body`, f.body, THREE.DoubleSide);
  const bezel = physical(`iv-${finish}-bezel`, f.bezel, THREE.FrontSide);
  // A dark gold body under a low champagne emission reads as a lit indicator
  // rather than a bright yellow dot.
  const led = new THREE.MeshStandardMaterial({
    name: 'iv-status-led',
    color: new THREE.Color(f.status.body ?? f.status.color),
    emissive: new THREE.Color(f.status.color),
    emissiveIntensity: f.status.intensity,
    roughness: 0.3,
    metalness: 0,
    toneMapped: false,
  });

  const created = [housing, body, bezel, led];
  root.traverse((child) => {
    if (!child.isMesh) return;
    const name = child.material?.name || '';
    if (name === 'Material.001') child.material = housing;
    else if (name === 'Material.002') child.material = body;
    else if (name === 'Material.004') child.material = bezel;
    else if (name === 'Material.003') child.material = led;
    else if (name === 'Material.005') {
      // Lens glass keeps its embedded texture (black disc, white catch-light).
      const lens = child.material.clone();
      lens.envMapIntensity = f.lens.envMapIntensity;
      lens.roughness = f.lens.roughness;
      // The 1024 px texture is seen small and at an angle: trilinear mipmaps
      // plus anisotropic filtering keep the catch-light crisp instead of smeared.
      for (const map of new Set([lens.map, lens.metalnessMap, lens.roughnessMap])) {
        if (!map) continue;
        map.anisotropy = Math.max(map.anisotropy || 1, anisotropy);
        map.needsUpdate = true;
      }
      created.push(lens);
      child.material = lens;
    }
    child.castShadow = false;
    child.receiveShadow = false;
  });
  return { led, status: f.status, created };
}

/**
 * Unique vertex positions of `root` in its own space (used for projected-bounds
 * framing, src/three/framing.js). `root` must not have a parent yet.
 */
function collectPoints(root) {
  root.updateMatrixWorld(true);
  const seen = new Set();
  const out = [];
  const v = new THREE.Vector3();
  root.traverse((child) => {
    if (!child.isMesh || !child.geometry?.attributes?.position) return;
    const pos = child.geometry.attributes.position;
    for (let i = 0; i < pos.count; i += 1) {
      v.fromBufferAttribute(pos, i).applyMatrix4(child.matrixWorld);
      const key = `${Math.round(v.x * 1e4)},${Math.round(v.y * 1e4)},${Math.round(v.z * 1e4)}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(v.x, v.y, v.z);
    }
  });
  return new Float32Array(out);
}

/**
 * Clones the loaded scene, centres it on its bounding sphere and scales it to
 * radius 1, then applies the material treatment. The cached GLTF stays pristine.
 * Returns the unique vertex positions (`points`, same space as `model`) for framing.
 */
export function prepareCameraModel(scene, options) {
  const clone = scene.clone(true);
  const box = new THREE.Box3().setFromObject(clone);
  const sphere = box.getBoundingSphere(new THREE.Sphere());
  clone.position.sub(sphere.center);
  const wrapper = new THREE.Group();
  wrapper.add(clone);
  wrapper.scale.setScalar(1 / sphere.radius);
  const points = collectPoints(wrapper);
  return {
    model: wrapper,
    points,
    ...treatMaterials(clone, options),
    bounds: { size: box.getSize(new THREE.Vector3()), radius: sphere.radius },
  };
}
