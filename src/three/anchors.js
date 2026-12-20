import { useLayoutEffect } from 'react';

/*
 * DOM → WebGL anchor registry. Lives outside the three.js chunk so pages can
 * register anchors before the stage has loaded.
 *
 * An anchor is an element whose box tells a 3D object where to sit and how big
 * to be. The stage reads the boxes every frame, so framing always follows the
 * responsive CSS layout (no hard-coded world positions per breakpoint).
 *
 * options (all optional):
 *   group     which object uses the anchor: 'camera' | 'emblem'
 *   order     sort order within the group (document order by default)
 *   yaw/pitch/roll   resting orientation at this anchor (radians; camera lens along +X,
 *             rotation order YZX: roll about the lens axis, pitch tilts the lens)
 *   fit       camera framing: 'bounds' (default) fits the model's projected bounding
 *             box at the resting pose, with a margin for the idle sweep and bob;
 *             'sphere' fits the bounding sphere (smaller, pose-independent)
 *   fill      multiplier on the fit: 1 = the fitted shape touches the slot box
 *             (default 0.92)
 *   offsetX/offsetY  shift as a fraction of the slot width / height, for an
 *             intentional asymmetric composition (offsetY > 0 moves down, like CSS)
 *   track     follow the mouse while at this anchor (desktop, default true)
 *   light     0..1 strength of the blue rim light at this anchor
 *   scroll    touch devices: turn slightly as the anchor scrolls up (default true);
 *             scrollYaw / scrollPitch set the turn at full progress (radians, |v| ≤ 0.35)
 *   mobile    overrides merged in below 768 px (any of the keys above)
 *   intro     emblem only: the startup sequence's anchor
 *   route     camera only: the pathname of the page the slot belongs to; the camera
 *             is drawn only while that page is the current route
 */

const anchors = new Map();
const listeners = new Set();
let version = 0;
// DEV only: the registry, for tools (scripts/render-camera-fallback.mjs reads the
// options each camera slot registers, so a still always matches its slot).
if (import.meta.env.DEV && typeof window !== 'undefined') window.__ivAnchors = anchors;

const notify = () => {
  for (const fn of listeners) fn();
};

export function registerAnchor(id, el, options = {}) {
  anchors.set(id, { id, el, options });
  version += 1;
  notify();
}

export function unregisterAnchor(id, el) {
  const entry = anchors.get(id);
  if (entry && entry.el === el) {
    anchors.delete(id);
    version += 1;
    notify();
  }
}

/**
 * Calls `fn` synchronously whenever an anchor registers or unregisters (inside
 * React's commit when a page mounts or unmounts). Returns the unsubscribe.
 */
export function onAnchorsChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

const cache = new Map(); // group -> { version, list }

/**
 * Anchors for a group, in document order (or explicit `order`). Called every
 * frame by the stage, so the sorted list is cached until anchors change.
 */
export function getAnchors(group) {
  const hit = cache.get(group);
  if (hit && hit.version === version && hit.list.every((e) => e.el.isConnected)) return hit.list;
  const list = [];
  for (const entry of anchors.values()) {
    if ((entry.options.group || 'camera') === group && entry.el.isConnected) list.push(entry);
  }
  cache.set(group, { version, list });
  list.sort((a, b) => {
    if (a.options.order !== undefined && b.options.order !== undefined) return a.options.order - b.options.order;
    const pos = a.el.compareDocumentPosition(b.el);
    return pos & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
  });
  return list;
}


/** Registers `ref.current` as an anchor while mounted. */
export function useStageAnchor(id, ref, options) {
  const key = options ? JSON.stringify(options) : '';
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    registerAnchor(id, el, key ? JSON.parse(key) : {});
    return () => unregisterAnchor(id, el);
  }, [id, ref, key]);
}
