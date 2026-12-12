/*
 * Mutable per-frame signals shared between DOM listeners and the WebGL stage.
 * Written by plain event listeners (no React), read inside useFrame.
 */

export const signals = {
  pointer: { x: 0, y: 0, active: false, last: 0 }, // -1..1, y up
  scrollY: 0,
  scrollVelocity: 0, // px per frame, smoothed
  orbPreset: 'hero',
  covered: false, // an opaque (ink) section fully covers the viewport
  frosted: false, // a frosted light section fully covers the viewport
};

let installed = false;

export function installSignalListeners() {
  if (installed || typeof window === 'undefined') return;
  installed = true;
  window.addEventListener(
    'pointermove',
    (e) => {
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
