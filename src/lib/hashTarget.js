import { leaderAnchorAliases } from '../content/leadership.js';

/*
 * URL fragments → elements, with aliases for ids that have been renamed, so
 * old inbound links keep working (e.g. /leadership#<old founder id> after the
 * founder name correction). Aliases are never rendered as ids or labels: the
 * page only carries the current ids, and Page.jsx rewrites the address to the
 * current fragment.
 */
const ALIASES = { ...leaderAnchorAliases };

function decode(hash) {
  const raw = String(hash || '').replace(/^#/, '');
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw; // malformed escape: use it as written
  }
}

/** The current id for a fragment (without '#'), following aliases. '' when empty. */
export function canonicalHash(hash) {
  const id = decode(hash);
  if (!id) return '';
  if (typeof document !== 'undefined' && document.getElementById(id)) return id;
  return ALIASES[id] || id;
}

/** True when the fragment is an old id that maps to a different current one. */
export function isAliasHash(hash) {
  const id = decode(hash);
  return Boolean(id) && canonicalHash(id) !== id;
}

/** The element a fragment points to, following aliases (null when absent). */
export function hashTarget(hash) {
  const id = canonicalHash(hash);
  return id && typeof document !== 'undefined' ? document.getElementById(id) : null;
}
