import { useEffect, useState } from 'react';

export const canObserve = () => typeof window !== 'undefined' && typeof window.IntersectionObserver === 'function';

/**
 * Elements taller than the viewport can never reach a large intersection ratio.
 * Caps the ratio so that ~60% of the viewport height being covered also counts.
 */
export function fitThreshold(el, threshold) {
  const t = Math.max(0, Math.min(1, Number(threshold) || 0));
  if (!el || t === 0 || typeof window === 'undefined') return t;
  const h = el.getBoundingClientRect().height;
  const vh = window.innerHeight || 1;
  return h > 0 ? Math.min(t, (vh * 0.6) / h) : t;
}

/**
 * Imperative in-view observer shared by the motion components (no React state).
 * Calls onChange(true) when the element reaches the threshold and, with once=false,
 * onChange(false) once it has fully left. Without IntersectionObserver it reports
 * true immediately so content is never left hidden. Returns a disconnect function.
 */
export function observeInView(el, { threshold = 0, rootMargin = '0px', once = true } = {}, onChange) {
  if (!el) return () => {};
  if (!canObserve()) {
    onChange(true);
    return () => {};
  }
  const ratio = fitThreshold(el, threshold);
  let inside = false;
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const hit = entry.isIntersecting && entry.intersectionRatio >= ratio - 0.001;
        if (hit && !inside) {
          inside = true;
          onChange(true);
          if (once) {
            observer.disconnect();
            return;
          }
        } else if (!entry.isIntersecting && inside && !once) {
          inside = false;
          onChange(false);
        }
      }
    },
    { threshold: ratio > 0 ? [0, ratio] : 0, rootMargin },
  );
  observer.observe(el);
  return () => observer.disconnect();
}

/**
 * True once (or while, with once=false) the referenced element is in view.
 * Without IntersectionObserver support it reports true so content is never hidden.
 *
 * @param {{ current: Element | null }} ref
 * @param {{ threshold?: number, once?: boolean, rootMargin?: string }} [options]
 */
export function useInView(ref, { threshold = 0, once = true, rootMargin = '0px' } = {}) {
  const [inView, setInView] = useState(() => !canObserve());

  useEffect(() => {
    const el = ref.current;
    if (!el || !canObserve()) return undefined;
    return observeInView(el, { threshold, once, rootMargin }, setInView);
  }, [ref, threshold, once, rootMargin]);

  return inView;
}

export default useInView;
