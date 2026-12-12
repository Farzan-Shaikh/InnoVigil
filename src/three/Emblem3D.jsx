import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { EMBLEM_VIEWBOX, emblemParts } from '../brand/emblem.js';
import { colors } from '../design/tokens.js';
import { appStore } from '../lib/store.js';
import { getAnchors } from './anchors.js';
import { easeOutCubic, rectToWorld } from './frame.js';

/*
 * Cinematic 3D emblem, extruded from the same path data as the flat SVG logo
 * (src/brand/emblem.js). Brushed titanium shield band, satin paper-white IV and
 * a red glass lens, following docs/BRAND.md (no swoosh, red only in the lens).
 * A cool rim light keeps the silhouette legible on charcoal.
 * Shown at 'emblem' anchors (startup sequence, About hero).
 */

/** Parses an absolute M/L/C/Z path (y-down) into THREE.Shapes (y-up, centred). */
function pathToShapes(d, cx, cy) {
  const tokens = d.match(/[MLCZ]|-?\d*\.?\d+(?:e[-+]?\d+)?/gi) || [];
  const shapes = [];
  let shape = null;
  let i = 0;
  const num = () => Number(tokens[i++]);
  const pt = () => {
    const x = num() - cx;
    const y = -(num() - cy);
    return [x, y];
  };
  while (i < tokens.length) {
    const cmd = tokens[i++];
    if (cmd === 'M') {
      shape = new THREE.Shape();
      shapes.push(shape);
      shape.moveTo(...pt());
    } else if (cmd === 'L') {
      shape.lineTo(...pt());
    } else if (cmd === 'C') {
      const [x1, y1] = pt();
      const [x2, y2] = pt();
      const [x, y] = pt();
      shape.bezierCurveTo(x1, y1, x2, y2, x, y);
    } else if (cmd === 'Z' || cmd === 'z') {
      shape?.closePath();
    }
  }
  return shapes;
}

function buildEmblemGeometry() {
  const cx = EMBLEM_VIEWBOX.width / 2;
  const cy = EMBLEM_VIEWBOX.height / 2;
  const extrude = (shapes, depth, bevel) =>
    new THREE.ExtrudeGeometry(shapes, {
      depth,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel * 0.8,
      bevelSegments: 4,
      curveSegments: 28,
    });

  const shield = extrude(pathToShapes(emblemParts.shield, cx, cy), 9, 1.6);
  shield.translate(0, 0, -4.5);
  const letters = extrude(
    [...pathToShapes(emblemParts.letterI, cx, cy), ...pathToShapes(emblemParts.letterV, cx, cy)],
    12,
    1.2,
  );
  letters.translate(0, 0, -6);
  const lensShape = new THREE.Shape();
  const { cx: lx, cy: ly, r } = emblemParts.lens;
  lensShape.absarc(lx - cx, -(ly - cy), r, 0, Math.PI * 2, false);
  const lens = extrude([lensShape], 10, 2.2);
  lens.translate(0, 0, -5);
  return { shield, letters, lens, radius: Math.hypot(EMBLEM_VIEWBOX.width, EMBLEM_VIEWBOX.height) / 2 };
}

export default function Emblem3D({ reduced }) {
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);
  const geo = useMemo(() => buildEmblemGeometry(), []);
  const mats = useMemo(() => {
    const set = {
      // Not fully metallic: a pure mirror only reflects the dark studio and
      // reads as black on charcoal; a diffuse share keeps it titanium-grey.
      titanium: new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#b9bcc0'),
        metalness: 0.78,
        roughness: 0.34,
        anisotropy: 0.6,
        anisotropyRotation: Math.PI / 2,
        clearcoat: 0.4,
        clearcoatRoughness: 0.2,
        envMapIntensity: 1.35,
      }),
      // Mostly dielectric so the letters keep their paper-white body colour
      // instead of mirroring the dark studio.
      satin: new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(colors.paper),
        metalness: 0.1,
        roughness: 0.42,
        clearcoat: 0.5,
        clearcoatRoughness: 0.25,
        envMapIntensity: 1.4,
        emissive: new THREE.Color(colors.paper),
        emissiveIntensity: 0.08,
      }),
      lens: new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(colors.gold500),
        emissive: new THREE.Color(colors.gold500),
        emissiveIntensity: 0.55,
        roughness: 0.12,
        metalness: 0.1,
        clearcoat: 1,
        clearcoatRoughness: 0.05,
      }),
    };
    // Always in the transparent pass so the fade never triggers a program switch.
    for (const m of Object.values(set)) m.transparent = true;
    return set;
  }, []);

  useEffect(
    () => () => {
      for (const key of ['shield', 'letters', 'lens']) geo[key].dispose();
      Object.values(mats).forEach((m) => m.dispose());
    },
    [geo, mats],
  );

  const root = useRef(null);
  const spin = useRef(null);
  const rim = useRef(null);
  const key = useRef(null);
  const live = useRef({ x: 0, y: 0, s: 0, appear: 0, ready: false, id: null, born: 0 });

  useFrame((state, delta) => {
    const g = root.current;
    if (!g) return;
    const dt = Math.min(delta, 1 / 20);
    const t = state.clock.elapsedTime;
    const L = live.current;
    const { intro, introEmblem } = appStore.get();

    // Use the first emblem anchor that is on screen.
    let target = null;
    let rect = null;
    for (const a of getAnchors('emblem')) {
      // The startup anchor counts only while the sequence asks for the emblem;
      // page anchors only once the page is visible.
      if (a.options.intro ? !(introEmblem && intro === 'playing') : intro !== 'done') continue;
      const r = a.el.getBoundingClientRect();
      if (r.bottom > -r.height * 0.5 && r.top < size.height + r.height * 0.5 && r.width > 0) {
        target = a;
        rect = r;
        break;
      }
    }

    if (target && target.id !== L.id) {
      L.id = target.id;
      L.born = t;
      L.ready = false;
    }
    L.appear = THREE.MathUtils.damp(L.appear, target ? 1 : 0, target ? 1.8 : 5, dt);
    if (!target && L.appear < 0.003) {
      g.visible = false;
      if (rim.current) rim.current.intensity = 0;
      if (key.current) key.current.intensity = 0;
      L.id = null;
      return;
    }
    g.visible = true;

    if (rect) {
      const w = rectToWorld(rect, size, camera, 0);
      const s = (Math.min(w.w, w.h) * (target.options.fill ?? 0.9)) / 2 / geo.radius;
      if (!L.ready) Object.assign(L, { x: w.x, y: w.y, s, ready: true });
      L.x = THREE.MathUtils.damp(L.x, w.x, 10, dt);
      L.y = THREE.MathUtils.damp(L.y, w.y, 10, dt);
      L.s = THREE.MathUtils.damp(L.s, s, 10, dt);
    }

    const a = easeOutCubic(L.appear);
    g.position.set(L.x, L.y, 0);
    g.scale.setScalar(Math.max(0.0001, L.s * (0.86 + 0.14 * a)));

    const age = t - L.born;
    const sweep = reduced ? 0 : (1 - easeOutCubic(Math.min(1, age / 1.6))) * -1.1;
    const idle = reduced ? 0 : Math.sin(t * 0.45) * 0.32;
    spin.current.rotation.set(reduced ? 0 : Math.sin(t * 0.33) * 0.06, idle + sweep, 0);

    // Rim light from upper right and behind, scaled to the emblem's size.
    if (rim.current) {
      const radius = geo.radius * L.s;
      rim.current.position.set(L.x + radius * 1.4, L.y + radius * 1.2, -radius * 1.1);
      rim.current.distance = radius * 6;
      rim.current.intensity = 14 * a * radius * radius;
    }
    // Soft key light from the upper left front, aimed at the emblem.
    if (key.current) {
      const radius = geo.radius * L.s;
      key.current.position.set(L.x - radius * 2, L.y + radius * 2.5, radius * 4);
      key.current.target.position.set(L.x, L.y, 0);
      key.current.target.updateMatrixWorld();
      key.current.intensity = 2.4 * a;
    }
    mats.lens.emissiveIntensity = reduced ? 0.6 : 0.45 + Math.sin(t * 2.2) * 0.2;
    for (const m of Object.values(mats)) m.opacity = a;
  });

  return (
    <>
      <pointLight ref={rim} intensity={0} decay={1.2} color="#e6eef7" />
      <directionalLight ref={key} intensity={0} color="#f6f3ec" />
      <group ref={root} visible={false}>
        <group ref={spin}>
          <mesh geometry={geo.shield} material={mats.titanium} />
          <mesh geometry={geo.letters} material={mats.satin} />
          <mesh geometry={geo.lens} material={mats.lens} />
        </group>
      </group>
    </>
  );
}
