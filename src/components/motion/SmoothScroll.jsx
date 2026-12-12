import { useEffect, useSyncExternalStore } from 'react';
import Lenis from 'lenis';
import { gsap, ScrollTrigger } from '../../lib/motion.js';
import { useReducedMotion } from '../../hooks/useReducedMotion.js';

/*
 * Lenis smooth scrolling driven by the GSAP ticker so ScrollTrigger and Lenis
 * share one clock. Disabled (native scrolling) when reduced motion is preferred.
 * The instance is a module singleton: mount <SmoothScroll> once, near the root.
 */

let instance = null;
const subscribers = new Set();
const locks = new Set();

function setInstance(next) {
  instance = next;
  for (const fn of subscribers) fn();
}

function subscribe(fn) {
  subscribers.add(fn);
  return () => subscribers.delete(fn);
}
const getInstance = () => instance;
const getServerInstance = () => null;

function applyLocks() {
  if (typeof document === 'undefined') return;
  const locked = locks.size > 0;
  document.documentElement.style.overflow = locked ? 'hidden' : '';
  if (instance) {
    if (locked) instance.stop();
    else instance.start();
  }
}

export default function SmoothScroll({ children }) {
  const reduced = useReducedMotion();

  useEffect(() => {
    if (reduced) return undefined;

    const lenis = new Lenis({ lerp: 0.1, smoothWheel: true, syncTouch: false, autoRaf: false });
    const onScroll = () => ScrollTrigger.update();
    lenis.on('scroll', onScroll);
    const update = (time) => lenis.raf(time * 1000);
    gsap.ticker.add(update);
    gsap.ticker.lagSmoothing(0);

    setInstance(lenis);
    if (locks.size > 0) lenis.stop();

    return () => {
      gsap.ticker.remove(update);
      gsap.ticker.lagSmoothing(500, 33); // GSAP default
      lenis.destroy();
      if (instance === lenis) setInstance(null);
    };
  }, [reduced]);

  return children;
}

/** The active Lenis instance, or null (reduced motion, SSR, not mounted). */
// eslint-disable-next-line react-refresh/only-export-components
export function useLenis() {
  return useSyncExternalStore(subscribe, getInstance, getServerInstance);
}

/** Jumps (or smooth-scrolls) to the top of the page, with or without Lenis. */
// eslint-disable-next-line react-refresh/only-export-components
export function scrollToTop({ immediate = true } = {}) {
  if (instance) {
    instance.scrollTo(0, { immediate, force: true });
    return;
  }
  if (typeof window !== 'undefined') window.scrollTo({ top: 0, left: 0, behavior: immediate ? 'instant' : 'smooth' });
}

/** Jumps to an absolute scroll position (history restoration), with or without Lenis. */
// eslint-disable-next-line react-refresh/only-export-components
export function scrollToY(y) {
  if (instance) {
    instance.resize();
    instance.scrollTo(y, { immediate: true, force: true });
    return;
  }
  window.scrollTo({ top: y, left: 0, behavior: 'instant' });
}

/** Scrolls an element to just below the fixed header, with or without Lenis. */
// eslint-disable-next-line react-refresh/only-export-components
export function scrollToElement(el, { immediate = false, offset = -96 } = {}) {
  if (!el) return;
  if (instance) {
    // A lazily mounted page may have just replaced a short fallback: Lenis must
    // re-measure its scroll limit first or the scroll is clamped short.
    instance.resize();
    instance.scrollTo(el, { offset, immediate, force: true, duration: 1.2 });
    return;
  }
  const top = el.getBoundingClientRect().top + window.scrollY + offset;
  window.scrollTo({ top, behavior: immediate ? 'instant' : 'smooth' });
}

/**
 * Locks page scrolling (startup sequence, mobile menu). Works with or without Lenis.
 * Each caller can pass its own key; scrolling resumes once every key is released.
 */
// eslint-disable-next-line react-refresh/only-export-components
export function stopScroll(key = 'default') {
  locks.add(key);
  applyLocks();
}

/** Releases a lock taken with stopScroll(key). */
// eslint-disable-next-line react-refresh/only-export-components
export function startScroll(key = 'default') {
  locks.delete(key);
  applyLocks();
}
