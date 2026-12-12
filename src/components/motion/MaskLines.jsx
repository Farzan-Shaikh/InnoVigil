import { useLayoutEffect, useRef } from 'react';
import { useReducedMotion } from '../../hooks/useReducedMotion.js';
import { canObserve, observeInView } from '../../hooks/useInView.js';

const EASE = 'cubic-bezier(0.16, 1, 0.3, 1)';

// The mask is padded (and the padding cancelled with a negative margin) so accents
// and descenders are not clipped while the layout stays identical to plain lines.
const S_MASK = {
  display: 'block',
  overflow: 'hidden',
  paddingTop: '0.06em',
  paddingBottom: '0.14em',
  marginTop: '-0.06em',
  marginBottom: '-0.14em',
};
const S_INNER = { display: 'block' };

/**
 * Lines that slide up from behind an overflow mask, one after another.
 * Text stays in the DOM normally (readable by assistive technology).
 */
export default function MaskLines({
  lines = [],
  as: Tag = 'div',
  className,
  lineClassName,
  delay = 0,
  stagger = 0.08,
  duration = 1.1,
  trigger = 'inview',
  threshold = 0.2,
  ...rest
}) {
  const ref = useRef(null);
  const reduced = useReducedMotion();
  const count = lines.length;

  useLayoutEffect(() => {
    const root = ref.current;
    if (!root || reduced) return undefined;
    if (trigger === 'inview' && !canObserve()) return undefined;

    const inners = Array.from(root.querySelectorAll('[data-mask-line]'));
    for (const el of inners) {
      el.style.transition = 'none';
      el.style.transform = 'translate3d(0, 110%, 0)';
    }
    const show = () => {
      inners.forEach((el, i) => {
        el.style.transition = `transform ${duration}s ${EASE} ${delay + i * stagger}s`;
        el.style.transform = '';
      });
    };

    let disconnect = null;
    if (trigger === 'mount') {
      void root.offsetWidth; // commit the hidden state so the transition runs
      show();
    } else {
      disconnect = observeInView(root, { threshold, once: true }, show);
    }

    return () => {
      disconnect?.();
      for (const el of inners) {
        el.style.transition = '';
        el.style.transform = '';
      }
    };
  }, [reduced, trigger, delay, stagger, duration, threshold, count]);

  return (
    <Tag ref={ref} className={className} {...rest}>
      {lines.map((line, i) => (
        <span key={i} className={lineClassName} style={S_MASK}>
          <span data-mask-line="" style={S_INNER}>
            {line}
          </span>
        </span>
      ))}
    </Tag>
  );
}
