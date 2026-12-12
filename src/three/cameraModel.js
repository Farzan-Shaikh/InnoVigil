import * as THREE from 'three';
import { colors } from '../design/tokens.js';

/*
 * Shared preparation of the supplied CCTV model, used by the live stage
 * (CCTVCamera.jsx) and by the static fallback renderer
 * (scripts/render-camera-fallback.mjs), so both show the same treatment.
 * The GLB file itself is never modified; see docs/MODEL_NOTES.md.
 */

export { CAMERA_MODEL_URL } from './assets.js';

/** Resting pose used by the fallback still (matches the desktop hero anchor). */
export const FALLBACK_POSE = { yaw: -2.55, pitch: -0.16, roll: 0 };

/** Runtime material treatment, keyed by the material names in the GLB. */
export function treatMaterials(root) {
  // Material.001: sun hood and wall plate. Material.002: camera body and arm.
  // The model is flat-faced low poly, so a fully metallic surface would mirror a
  // single direction of the (dark) studio and read as flat black. Moderate
  // metalness keeps a diffuse share that picks up the key light on every facet,
  // while the clearcoat carries the studio highlights.
  const housing = new THREE.MeshPhysicalMaterial({
    name: 'iv-gunmetal',
    color: new THREE.Color('#41454b'),
    metalness: 0.55,
    roughness: 0.4,
    clearcoat: 0.8,
    clearcoatRoughness: 0.16,
    envMapIntensity: 1.5,
    side: THREE.DoubleSide,
  });
  const body = new THREE.MeshPhysicalMaterial({
    name: 'iv-titanium',
    color: new THREE.Color('#a9adb2'),
    metalness: 0.62,
    roughness: 0.36,
    clearcoat: 0.45,
    clearcoatRoughness: 0.24,
    envMapIntensity: 1.3,
    side: THREE.DoubleSide,
  });
  const bezel = new THREE.MeshPhysicalMaterial({
    name: 'iv-dark-chrome',
    color: new THREE.Color('#0d0e10'),
    metalness: 1,
    roughness: 0.16,
    envMapIntensity: 1.4,
  });
  const led = new THREE.MeshStandardMaterial({
    name: 'iv-signal-led',
    color: new THREE.Color(colors.gold300),
    emissive: new THREE.Color(colors.gold300),
    emissiveIntensity: 1.2,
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
      // Lens glass keeps its embedded texture; only reflections are boosted.
      const lens = child.material.clone();
      lens.envMapIntensity = 1.8;
      lens.roughness = 0.08;
      created.push(lens);
      child.material = lens;
    }
    child.castShadow = false;
    child.receiveShadow = false;
  });
  return { led, created };
}

/**
 * Clones the loaded scene, centres it on its bounding sphere and scales it to
 * radius 1, then applies the material treatment. The cached GLTF stays pristine.
 */
export function prepareCameraModel(scene) {
  const clone = scene.clone(true);
  const box = new THREE.Box3().setFromObject(clone);
  const sphere = box.getBoundingSphere(new THREE.Sphere());
  clone.position.sub(sphere.center);
  const wrapper = new THREE.Group();
  wrapper.add(clone);
  wrapper.scale.setScalar(1 / sphere.radius);
  return { model: wrapper, ...treatMaterials(clone), bounds: { size: box.getSize(new THREE.Vector3()), radius: sphere.radius } };
}
