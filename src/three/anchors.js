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
 *   yaw/pitch/roll   orientation of the object while it rests at this anchor (radians)
 *   fill      fraction of the anchor box the object's bounding sphere fills (default 0.9)
 *   track     follow the pointer while at this anchor (default true)
 *   light     0..1 strength of the red accent light at this anchor
 */

const anchors = new Map();
let version = 0;

export function registerAnchor(id, el, options = {}) {
  anchors.set(id, { id, el, options });
  version += 1;
}

export function unregisterAnchor(id, el) {
  const entry = anchors.get(id);
  if (entry && entry.el === el) {
    anchors.delete(id);
    version += 1;
  }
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
