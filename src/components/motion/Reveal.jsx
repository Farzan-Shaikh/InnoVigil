import { useLayoutEffect, useRef } from 'react';
import { useReducedMotion } from '../../hooks/useReducedMotion.js';
import { canObserve, observeInView } from '../../hooks/useInView.js';

const EASE = 'cubic-bezier(0.16, 1, 0.3, 1)';

/**
 * Fades and lifts a block into place when it enters the viewport.
 * The hidden state is only applied from JS once IntersectionObserver is known to
 * exist, so content can never be left permanently invisible. Uses CSS transitions
 * written straight to the element (no React re-render). Inline `opacity`,
 * `transform` and `transition` on this element are controlled by the component.
 */
export default function Reveal({
  as: Tag = 'div',
  delay = 0,
  y = 28,
  // One timing for every block reveal on the site (MaskLines headings run a little longer).
  duration = 0.7,
  // fade={false} keeps the content painted (transform only). Use it for
  // above-the-fold text so it can count as the Largest Contentful Paint.
  fade = true,
  className,
  once = true,
  threshold = 0.18,
  children,
  ...rest
}) {
  const ref = useRef(null);
  const reduced = useReducedMotion();

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || reduced || !canObserve()) return undefined;
    const s = el.style;

    const hide = () => {
      s.transition = 'none';
      if (fade) s.opacity = '0';
      s.transform = `translate3d(0, ${y}px, 0)`;
    };
    const show = () => {
      s.transition = `opacity ${duration}s ${EASE} ${delay}s, transform ${duration}s ${EASE} ${delay}s`;
      s.opacity = '';
      s.transform = '';
    };

    hide();
    const disconnect = observeInView(el, { threshold, once }, (inView) => (inView ? show() : hide()));

    return () => {
      disconnect();
      s.transition = '';
      s.opacity = '';
      s.transform = '';
    };
  }, [reduced, y, duration, delay, once, threshold, fade]);

  return (
    <Tag ref={ref} className={className} {...rest}>
      {children}
    </Tag>
  );
}
