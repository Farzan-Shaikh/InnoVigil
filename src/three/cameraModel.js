import * as THREE from 'three';
import { colors, materials } from '../design/tokens.js';
import { compileBeforeFirstDraw } from './warmup.js';

/*
 * Shared preparation of the supplied CCTV model, used by the live stage
 * (CCTVCamera.jsx) and by the static fallback renderer
 * (scripts/render-camera-fallback.mjs), so both show the same treatment.
 * The GLB file and its geometry are never modified; everything here is a
 * runtime material or light. See docs/MODEL_NOTES.md.
 */

export { CAMERA_MODEL_URL } from './assets.js';

/*
 * Material finishes, keyed by role. The GLB names its materials
 * Material.001 (sun hood and wall plate), .002 (body and arm), .003 (status
 * LED), .004 (lens bezel) and .005 (textured lens glass).
 *
 * The model is flat-faced low poly, so a fully metallic surface mirrors one
 * direction of the dark studio and reads as flat black. Moderate metalness
 * keeps a diffuse share that picks up the key light on every facet, while the
 * clearcoat carries the studio highlights.
 *
 * Shader-level details (no geometry change):
 *   housing.edge  a narrow cool Fresnel edge on faces seen at a grazing angle,
 *                 so the deep blue hood separates from the navy page
 *   lens.dome     the flat lens disc is shaded as slightly domed glass: its
 *                 normal tilts toward the rim, so studio reflections form a
 *                 small, clean highlight that travels across the glass as the
 *                 camera turns (a flat disc reflects one direction only)
 *   status.core   only the centre of the LED cap glows: a small champagne point
 *                 in a dark bronze ring instead of a flat beige disc
 */
export const CAMERA_FINISHES = {
  // Phase 1: gunmetal hood, titanium body, dark chrome bezel (champagne status light).
  graphite: {
    housing: { color: '#41454b', metalness: 0.55, roughness: 0.4, clearcoat: 0.8, clearcoatRoughness: 0.16, envMapIntensity: 1.5 },
    body: { color: '#a9adb2', metalness: 0.62, roughness: 0.36, clearcoat: 0.45, clearcoatRoughness: 0.24, envMapIntensity: 1.3 },
    bezel: { color: '#0d0e10', metalness: 1, roughness: 0.16, envMapIntensity: 1.4 },
    lens: { roughness: 0.08, envMapIntensity: 1.8 },
    status: { color: materials.cameraStatus, body: materials.cameraStatus, intensity: 1.2, pulse: 0.45 },
  },
  // Phase 2 corporate: lacquered deep-blue hood with a cool edge, satin titanium
  // body, dark bezel, domed dark glass and a small champagne status point.
  corporate: {
    housing: {
      color: materials.cameraHousing,
      metalness: 0.42,
      roughness: 0.34,
      clearcoat: 0.85,
      clearcoatRoughness: 0.16,
      envMapIntensity: 1.45,
      satin: 0.18,
      edge: { color: materials.cameraEdge, strength: 0.6, power: 4 },
    },
    body: {
      color: materials.cameraBody,
      metalness: 0.85,
      roughness: 0.33,
      clearcoat: 0.15,
      clearcoatRoughness: 0.3,
      envMapIntensity: 1.4,
      satin: 0.48,
    },
    bezel: { color: materials.cameraBezel, metalness: 0.78, roughness: 0.32, clearcoat: 0.45, clearcoatRoughness: 0.14, envMapIntensity: 1 },
    lens: { roughness: 0.05, envMapIntensity: 2.2, clearcoat: 1, clearcoatRoughness: 0.04, ior: 1.6, dome: 0.62, maps: 'colour', dot: 0.35, studio: true },
    status: { color: materials.cameraStatus, body: materials.cameraStatusBody, intensity: 1.15, pulse: 0.14, core: [0.12, 0.52] },
  },
};

/** The finish in use. Set to 'graphite' to restore the Phase 1 look. */
export const CAMERA_FINISH = 'corporate';

/*
 * Lights that travel with the camera (offsets are multiples of the model's
 * world scale, relative to its pivot). Shared with the fallback renderer.
 *   key   warm-white key from the upper left front
 *   edge  narrow cool edge light from above and behind: lights the hood's top
 *         and back edges, which the camera sees almost edge-on
 *   rim   cool royal-blue rim from below and behind;
 *         strength = base + perLight × the anchor's `light` option
 *   kick  faint warm edge from the upper right, behind
 */
export const CAMERA_LIGHTS = {
  key: { color: '#fff0dc', intensity: 3.1, offset: [-2.5, 3.5, 5] },
  edge: { color: materials.cameraEdge, intensity: 2.2, offset: [0.6, 2.6, -2.4] },
  // Short ranges keep both point lights on the camera: at the Phase 1 range they
  // left a glowing dot on the orbs behind it.
  rim: { color: colors.blue500, base: 1.1, perLight: 10, offset: [0.3, -1.1, -0.75], distance: 1.3, decay: 2 },
  kick: { color: colors.gold300, intensity: 0.55, offset: [1.8, 1.1, -1.4], distance: 2.1, decay: 2 },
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
 * Disc geometry of a mesh (the lens glass or the LED cap) for the shader
 * patches below: centre and axis in geometry space, and the factor that turns
 * a view-space offset into a fraction of the disc radius.
 */
function discOf(mesh) {
  const g = mesh.geometry;
  const pos = g.attributes.position;
  const nrm = g.attributes.normal;
  const box = new THREE.Box3().setFromBufferAttribute(pos);
  const centre = box.getCenter(new THREE.Vector3());
  // Axis: the dominant (area-weighted by count) normal direction.
  const axis = new THREE.Vector3();
  const v = new THREE.Vector3();
  for (let i = 0; i < nrm.count; i += 1) {
    v.fromBufferAttribute(nrm, i);
    if (v.dot(axis) < 0 && axis.lengthSq() > 0) v.negate();
    axis.add(v);
  }
  axis.normalize();
  // Radius measured in the model's own (uniformly scaled) space, so the
  // node's non-uniform scale does not make the disc elliptical.
  mesh.updateWorldMatrix(true, false);
  const m = mesh.matrixWorld;
  const normalMatrix = new THREE.Matrix3().getNormalMatrix(m);
  const axisW = axis.clone().applyMatrix3(normalMatrix).normalize();
  const centreW = centre.clone().applyMatrix4(m);
  let radius = 0;
  for (let i = 0; i < pos.count; i += 1) {
    v.fromBufferAttribute(pos, i).applyMatrix4(m).sub(centreW);
    v.addScaledVector(axisW, -v.dot(axisW));
    radius = Math.max(radius, v.length());
  }
  const lambdaZ = new THREE.Vector3().setFromMatrixColumn(m, 2).length();
  return { centre, axis, invRadius: radius > 0 ? lambdaZ / radius : 1 };
}

/**
 * Satin shading for flat-faced parts: the shading normal leans slightly toward
 * the normal of the ellipsoid that encloses the part, so every flat face carries
 * a soft gradient (as brushed metal with eased edges does) instead of one flat
 * tone. `amount` 0 = flat. Optional `edge` adds the cool Fresnel edge as well.
 */
function addSatin(material, mesh, amount, edge) {
  const box = new THREE.Box3().setFromBufferAttribute(mesh.geometry.attributes.position);
  const centre = box.getCenter(new THREE.Vector3());
  const half = box.getSize(new THREE.Vector3()).multiplyScalar(0.5);
  const inv2 = new THREE.Vector3(1 / Math.max(1e-6, half.x ** 2), 1 / Math.max(1e-6, half.y ** 2), 1 / Math.max(1e-6, half.z ** 2));
  const uniforms = {
    uIvSatin: { value: amount },
    uIvSatinCentre: { value: centre },
    uIvSatinInv2: { value: inv2 },
    uIvEdge: { value: new THREE.Color(edge?.color ?? '#000000').multiplyScalar(edge?.strength ?? 0) },
    uIvEdgePower: { value: edge?.power ?? 4 },
  };
  material.userData.satin = uniforms;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uIvSatinCentre;\nuniform vec3 uIvSatinInv2;\nvarying vec3 vIvRound;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvIvRound = normalMatrix * ((transformed - uIvSatinCentre) * uIvSatinInv2);');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uIvSatin;\nuniform vec3 uIvEdge;\nuniform float uIvEdgePower;\nvarying vec3 vIvRound;')
      .replace(
        '#include <clearcoat_normal_fragment_maps>',
        /* glsl */ `
        #include <clearcoat_normal_fragment_maps>
        {
          vec3 ivE = faceDirection * normalize(vIvRound);
          float ivD = dot(ivE, normal);
          vec3 ivT = (ivE - ivD * normal) * uIvSatin * smoothstep(0.0, 0.35, ivD);
          normal = normalize(normal + ivT);
          #ifdef USE_CLEARCOAT
            clearcoatNormal = normalize(clearcoatNormal + ivT);
          #endif
        }
        `,
      )
      .replace(
        '#include <opaque_fragment>',
        /* glsl */ `
        float ivFacing = clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0);
        outgoingLight += uIvEdge * pow(1.0 - ivFacing, uIvEdgePower);
        #include <opaque_fragment>
        `,
      );
  };
  material.customProgramCacheKey = () => 'iv-camera-satin-v1';
}

/** Vertex/fragment declarations shared by the disc patches. */
function discVertex(shader, disc) {
  Object.assign(shader.uniforms, {
    uIvDiscCentre: { value: disc.centre },
    uIvDiscAxis: { value: disc.axis },
    uIvDiscInvRadius: { value: disc.invRadius },
  });
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nuniform vec3 uIvDiscCentre;\nuniform vec3 uIvDiscAxis;\nuniform float uIvDiscInvRadius;\nvarying vec3 vIvDisc;\nvarying vec3 vIvAxis;')
    .replace(
      '#include <project_vertex>',
      /* glsl */ `
      #include <project_vertex>
      // Offset from the disc centre in view space, 1.0 at the rim.
      mat3 ivMv = mat3(modelViewMatrix);
      vIvDisc = ivMv * (transformed - uIvDiscCentre) * (uIvDiscInvRadius / length(ivMv[2]));
      vIvAxis = normalize(normalMatrix * uIvDiscAxis);
      `,
    );
  shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vIvDisc;\nvarying vec3 vIvAxis;');
}

/** Lens glass: shade the flat disc as a shallow dome (normal tilts outward toward the rim). */
function addDome(material, disc, dome) {
  const uniforms = { uIvDome: { value: dome } };
  material.userData.dome = uniforms;
  material.onBeforeCompile = (shader) => {
    discVertex(shader, disc);
    Object.assign(shader.uniforms, uniforms);
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uIvDome;').replace(
      '#include <clearcoat_normal_fragment_maps>',
      /* glsl */ `
      #include <clearcoat_normal_fragment_maps>
      {
        vec3 ivAxis = faceDirection * normalize(vIvAxis);
        vec3 ivQ = vIvDisc - dot(vIvDisc, ivAxis) * ivAxis;
        float ivCap = smoothstep(0.75, 0.95, dot(normal, ivAxis));
        normal = normalize(normal + uIvDome * ivCap * ivQ);
        #ifdef USE_CLEARCOAT
          clearcoatNormal = normalize(clearcoatNormal + uIvDome * ivCap * ivQ);
        #endif
      }
      `,
    );
  };
  material.customProgramCacheKey = () => 'iv-camera-dome-v1';
}

/** Status LED: emission only in the centre of the cap (a small point in a dark ring). */
function addCore(material, disc, [inner, outer]) {
  const uniforms = { uIvCore: { value: new THREE.Vector2(inner, outer) } };
  material.userData.core = uniforms;
  material.onBeforeCompile = (shader) => {
    discVertex(shader, disc);
    Object.assign(shader.uniforms, uniforms);
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec2 uIvCore;').replace(
      '#include <emissivemap_fragment>',
      /* glsl */ `
      #include <emissivemap_fragment>
      {
        vec3 ivAxis = normalize(vIvAxis);
        vec3 ivQ = vIvDisc - dot(vIvDisc, ivAxis) * ivAxis;
        float ivCap = smoothstep(0.8, 0.97, abs(dot(normal, ivAxis)));
        totalEmissiveRadiance *= ivCap * (1.0 - smoothstep(uIvCore.x, uIvCore.y, length(ivQ)));
      }
      `,
    );
  };
  material.customProgramCacheKey = () => 'iv-camera-core-v1';
}

/*
 * The lens glass reflects its own small studio (as product photography lights a
 * lens separately): a dim navy room, one soft warm window and a thin cool strip,
 * placed so that at the hero poses the window sits on the upper glass and slides
 * across it during the entrance turn. Directions are world space (the lens faces
 * left-front at the hero). Rendered once into a PMREM.
 */
export const LENS_STUDIO = {
  // PMREM face size (as the stage environment). Cost note: on a software
  // renderer (SwiftShader, tests only: such devices get the static stage) this
  // second PMREM adds ~2 s of main-thread work when the camera mounts; 128 px
  // was measured no faster, so the cost is setup, not resolution. On a GPU it
  // is a millisecond-scale render. See docs/MODEL_NOTES.md, "Performance".
  size: 256,
  sky: { top: '#13233b', horizon: '#0a1526', bottom: '#020407' },
  cards: [
    { color: '#fff2df', intensity: 2.6, size: [5.5, 3.4], position: [-9.8, 1.0, 0.2] },
    { color: '#d2e3f8', intensity: 0.9, size: [8, 0.5], position: [-6.5, -3.6, 6.2] },
  ],
};

/** Soft-edged card (rounded rectangle, eased falloff), as a DataTexture (no DOM). */
function softCardTexture(size = 64, feather = 0.4) {
  const data = new Uint8Array(size * size * 4);
  for (let j = 0; j < size; j += 1) {
    for (let i = 0; i < size; i += 1) {
      const u = Math.abs(((i + 0.5) / size) * 2 - 1);
      const v = Math.abs(((j + 0.5) / size) * 2 - 1);
      const d = (u ** 4 + v ** 4) ** 0.25; // superellipse: a rounded rectangle
      const t = Math.min(1, Math.max(0, (d - (1 - feather)) / feather));
      const k = (j * size + i) * 4;
      data[k] = 255;
      data[k + 1] = 255;
      data[k + 2] = 255;
      data[k + 3] = Math.round(255 * (1 - t * t * (3 - 2 * t)));
    }
  }
  const texture = new THREE.DataTexture(data, size, size);
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

/** Puts `target` on the lens glass; returns the cleanup. */
function applyLensTarget(lens, target) {
  lens.envMap = target.texture;
  lens.needsUpdate = true;
  return () => {
    lens.envMap = null;
    target.dispose();
  };
}

/**
 * Gives the lens material its own studio reflection (when the finish asks for
 * it). Synchronous: the still renderer calls it from a layout effect, before the
 * first frame. Returns the cleanup.
 */
export function attachLensEnvironment(renderer, lens, finish = CAMERA_FINISH) {
  const f = CAMERA_FINISHES[finish] || CAMERA_FINISHES.corporate;
  if (!lens || !renderer || !f.lens.studio) return () => {};
  return applyLensTarget(lens, createLensEnvironment(renderer));
}

/**
 * attachLensEnvironment() for the live stage: the studio's materials are linked in
 * the background first and `pmrem`, the stage's prepared generator, filters it
 * (src/three/warmup.js), so nothing waits on a shader link. Resolves to the cleanup.
 */
export async function attachLensEnvironmentAsync(renderer, lens, { pmrem, camera }, finish = CAMERA_FINISH) {
  const f = CAMERA_FINISHES[finish] || CAMERA_FINISHES.corporate;
  if (!lens || !renderer || !f.lens.studio) return () => {};
  const studio = createLensStudio();
  try {
    await compileBeforeFirstDraw(renderer, studio.scene, camera, null, { offscreen: true });
    return applyLensTarget(lens, pmrem.fromScene(studio.scene, 0.01, 0.1, 100, { size: LENS_STUDIO.size ?? 256 }));
  } finally {
    studio.dispose();
  }
}

/** PMREM of LENS_STUDIO for the lens glass. Caller disposes the returned render target. */
export function createLensEnvironment(renderer, studio = LENS_STUDIO) {
  const { scene, dispose } = createLensStudio(studio);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const target = pmrem.fromScene(scene, 0.01, 0.1, 100, { size: studio.size ?? 256 });
  pmrem.dispose();
  dispose();
  return target;
}

/** The scene LENS_STUDIO describes: a gradient room and soft cards. Caller disposes. */
function createLensStudio(studio = LENS_STUDIO) {
  const scene = new THREE.Scene();
  const disposables = [];
  // Room: a vertical gradient on a large sphere.
  const sky = new THREE.SphereGeometry(40, 32, 16);
  const top = new THREE.Color(studio.sky.top);
  const horizon = new THREE.Color(studio.sky.horizon);
  const bottom = new THREE.Color(studio.sky.bottom);
  const colours = [];
  const p = sky.attributes.position;
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i += 1) {
    const y = p.getY(i) / 40;
    if (y >= 0) c.copy(horizon).lerp(top, Math.min(1, y * 1.4));
    else c.copy(horizon).lerp(bottom, Math.min(1, -y * 2.2));
    colours.push(c.r, c.g, c.b);
  }
  sky.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  const skyMaterial = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, depthWrite: false });
  scene.add(new THREE.Mesh(sky, skyMaterial));
  disposables.push(sky, skyMaterial);
  const card = softCardTexture();
  const plane = new THREE.PlaneGeometry(1, 1);
  disposables.push(card, plane);
  for (const spec of studio.cards) {
    const material = new THREE.MeshBasicMaterial({
      color: new THREE.Color(spec.color).multiplyScalar(spec.intensity),
      map: card,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(plane, material);
    mesh.scale.set(spec.size[0], spec.size[1], 1);
    mesh.position.set(...spec.position);
    mesh.lookAt(0, 0, 0);
    scene.add(mesh);
    disposables.push(material);
  }
  return { scene, dispose: () => disposables.forEach((d) => d.dispose()) };
}

/**
 * Runtime material treatment, keyed by the material names in the GLB.
 * @param {THREE.Object3D} root  must already sit in its final model space (see prepareCameraModel)
 * @param {{ finish?: keyof CAMERA_FINISHES, anisotropy?: number }} [options]
 *   anisotropy: texture filtering for the lens texture (renderer maximum, capped by the caller)
 */
export function treatMaterials(root, { finish = CAMERA_FINISH, anisotropy = 1 } = {}) {
  const f = CAMERA_FINISHES[finish] || CAMERA_FINISHES.corporate;
  const housing = physical(`iv-${finish}-housing`, f.housing, THREE.DoubleSide);
  const body = physical(`iv-${finish}-body`, f.body, THREE.DoubleSide);
  const bezel = physical(`iv-${finish}-bezel`, f.bezel, THREE.FrontSide);
  // A dark bronze cap under a champagne emission reads as a lit indicator
  // rather than a bright yellow dot.
  const led = new THREE.MeshStandardMaterial({
    name: 'iv-status-led',
    color: new THREE.Color(f.status.body ?? f.status.color),
    emissive: new THREE.Color(f.status.color),
    emissiveIntensity: f.status.intensity,
    roughness: 0.28,
    metalness: 0.4,
    toneMapped: false,
  });

  const created = [housing, body, bezel, led];
  const lenses = [];
  root.traverse((child) => {
    if (!child.isMesh) return;
    const name = child.material?.name || '';
    if (name === 'Material.001') {
      child.material = housing;
      if (f.housing.satin !== undefined || f.housing.edge) addSatin(housing, child, f.housing.satin ?? 0, f.housing.edge);
    } else if (name === 'Material.002') {
      child.material = body;
      if (f.body.satin !== undefined || f.body.edge) addSatin(body, child, f.body.satin ?? 0, f.body.edge);
    } else if (name === 'Material.004') child.material = bezel;
    else if (name === 'Material.003') {
      child.material = led;
      if (f.status.core) addCore(led, discOf(child), f.status.core);
    } else if (name === 'Material.005') {
      // Lens glass keeps its embedded texture (black disc, white catch-light),
      // as dark, clear-coated glass.
      const src = child.material;
      // maps: 'all' keeps the texture's metal/roughness channels (its white dot
      // then renders as a grey ring), 'colour' uses it as colour only (a small
      // catch-light dot on uniform glass), 'none' drops it.
      const maps = f.lens.maps ?? 'all';
      const lens = new THREE.MeshPhysicalMaterial({
        name: `iv-${finish}-lens`,
        color: maps === 'none' ? new THREE.Color(f.lens.color ?? '#000000') : src.color.clone().multiplyScalar(f.lens.dot ?? 1),
        map: maps === 'none' ? null : src.map,
        metalness: maps === 'all' ? src.metalness : 0,
        metalnessMap: maps === 'all' ? src.metalnessMap : null,
        roughness: f.lens.roughness,
        roughnessMap: maps === 'all' ? src.roughnessMap : null,
        envMapIntensity: f.lens.envMapIntensity,
        clearcoat: f.lens.clearcoat ?? 0,
        clearcoatRoughness: f.lens.clearcoatRoughness ?? 0,
        ior: f.lens.ior ?? 1.5,
        side: src.side,
      });
      // The 1024 px texture is seen small and at an angle: trilinear mipmaps
      // plus anisotropic filtering keep the catch-light crisp instead of smeared.
      for (const map of new Set([lens.map, lens.metalnessMap, lens.roughnessMap])) {
        if (!map) continue;
        map.anisotropy = Math.max(map.anisotropy || 1, anisotropy);
        map.needsUpdate = true;
      }
      if (f.lens.dome) addDome(lens, discOf(child), f.lens.dome);
      created.push(lens);
      lenses.push(lens);
      child.material = lens;
    }
    child.castShadow = false;
    child.receiveShadow = false;
  });
  // DEV only: live look development from the console or a capture script.
  if (import.meta.env.DEV && typeof window !== 'undefined') {
    window.__ivCameraLook = { housing, body, bezel, led, lens: lenses[0], lights: CAMERA_LIGHTS };
  }
  return { led, status: f.status, created, lens: lenses[0] || null };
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
