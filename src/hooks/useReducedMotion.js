import { useSyncExternalStore } from 'react';

const QUERY = '(prefers-reduced-motion: reduce)';
const canUseDOM = typeof window !== 'undefined' && typeof document !== 'undefined';

let mql = null;
function getMql() {
  if (!canUseDOM || typeof window.matchMedia !== 'function') return null;
  mql ??= window.matchMedia(QUERY);
  return mql;
}

/**
 * Non-hook check, for code outside React (startup sequence, GSAP setup).
 * `<html data-motion="reduce">` forces reduced motion (test override).
 */
export function prefersReducedMotion() {
  if (!canUseDOM) return false;
  if (document.documentElement.dataset.motion === 'reduce') return true;
  return Boolean(getMql()?.matches);
}

function subscribe(onChange) {
  if (!canUseDOM) return () => {};
  const media = getMql();
  media?.addEventListener('change', onChange);
  let observer = null;
  if (typeof MutationObserver === 'function') {
    observer = new MutationObserver(onChange);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-motion'] });
  }
  return () => {
    media?.removeEventListener('change', onChange);
    observer?.disconnect();
  };
}

const getServerSnapshot = () => false;

/** True when the user prefers reduced motion (live-updating, SSR-safe). */
export function useReducedMotion() {
  return useSyncExternalStore(subscribe, prefersReducedMotion, getServerSnapshot);
}

export default useReducedMotion;
