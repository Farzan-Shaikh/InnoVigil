import { getAnchors } from './anchors.js';
import { appStore } from '../lib/store.js';

/*
 * Mutable per-frame signals shared between DOM listeners and the WebGL stage.
 * Written by plain event listeners (no React), read inside useFrame.
 */

export const signals = {
  pointer: { x: 0, y: 0, active: false, last: 0 }, // -1..1, y up (mouse only)
  scrollY: 0,
  scrollVelocity: 0, // px per frame, smoothed
  orbPreset: 'hero',
  covered: false, // an opaque (ink) section fully covers the viewport
  frosted: false, // a frosted light section fully covers the viewport
  // Written by the stage itself.
  loop: 'live', // frame-loop mode (Stage.jsx): live | frosted | still | paused | idle
  orbsHidden: false, // every orb has faded out (preset 'off')
  cameraVisible: false, // the CCTV model was drawn in the last frame
};

let installed = false;

export function installSignalListeners() {
  if (installed || typeof window === 'undefined') return;
  installed = true;
  window.addEventListener(
    'pointermove',
    (e) => {
      // Touch and pen never steer the camera or the orbs.
      if (e.pointerType !== 'mouse') return;
      signals.pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      signals.pointer.y = -((e.clientY / window.innerHeight) * 2 - 1);
      signals.pointer.active = true;
      signals.pointer.last = performance.now();
    },
    { passive: true },
  );
  document.addEventListener('mouseleave', () => {
    signals.pointer.active = false;
  });
}

/**
 * Samples layout-driven signals: which orb preset section is at the viewport
 * centre and whether an opaque section covers the whole viewport.
 * Cheap enough to run on scroll (a handful of rect reads).
 */
export function sampleLayout() {
  if (typeof document === 'undefined') return;
  const vh = window.innerHeight;
  const centre = vh * 0.5;
  let preset = null;
  for (const el of document.querySelectorAll('[data-orbs]')) {
    const r = el.getBoundingClientRect();
    if (r.top <= centre && r.bottom > centre) {
      preset = el.dataset.orbs;
      break;
    }
  }
  if (preset) signals.orbPreset = preset;

  const fills = (el) => {
    const r = el.getBoundingClientRect();
    return r.top <= 0 && r.bottom >= vh;
  };
  let covered = false;
  for (const el of document.querySelectorAll('[data-stage-cover]')) {
    if (fills(el)) {
      covered = true;
      break;
    }
  }
  signals.covered = covered;

  let frosted = false;
  if (!covered) {
    for (const el of document.querySelectorAll('main [data-theme="light"]')) {
      if (fills(el)) {
        frosted = true;
        break;
      }
    }
  }
  signals.frosted = frosted;
}

/**
 * True while a camera or emblem anchor that is allowed to show is on (or just
 * off) screen, i.e. while the stage has an object to draw or fade.
 */
export function anchorsNeedFrames() {
  if (typeof window === 'undefined') return false;
  const vh = window.innerHeight;
  const { intro, introEmblem } = appStore.get();
  const near = (el) => {
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && r.bottom > -r.height * 0.5 && r.top < vh + r.height * 0.5;
  };
  if (intro === 'done') {
    for (const a of getAnchors('camera')) if (near(a.el)) return true;
  }
  for (const a of getAnchors('emblem')) {
    const allowed = a.options.intro ? introEmblem && intro === 'playing' : intro === 'done';
    if (allowed && near(a.el)) return true;
  }
  return false;
}
