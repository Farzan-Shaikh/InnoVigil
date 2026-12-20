import { useLayoutEffect, useRef } from 'react';
import { useReducedMotion } from '../../hooks/useReducedMotion.js';
import { canObserve, observeInView } from '../../hooks/useInView.js';

const EASE = 'cubic-bezier(0.16, 1, 0.3, 1)';
// 1.0 s (was 1.4 s): close to the 0.7–0.9 s of the text reveals beside the images.
const DURATION = 1.0;
const START_SCALE = 1.08;

const S_WRAP = { overflow: 'hidden' };
// The clip lives on a full-size inner layer: IntersectionObserver treats a target
// clipped by its own clip-path as not intersecting, so the outer wrapper is observed.
const S_CLIP = { display: 'block', width: '100%', height: '100%' };
const S_MEDIA = { display: 'block', width: '100%', height: '100%', transformOrigin: '50% 50%' };

/**
 * Wipes an image in from the bottom (clip-path) while the media settles from a
 * slight zoom. Children should be an <img> or <picture> sized to fill the wrapper.
 */
export default function ImageReveal({ as: Tag = 'div', children, className, delay = 0, threshold = 0.2, style, ...rest }) {
  const wrapRef = useRef(null);
  const clipRef = useRef(null);
  const mediaRef = useRef(null);
  const reduced = useReducedMotion();

  useLayoutEffect(() => {
    const wrap = wrapRef.current;
    const clip = clipRef.current;
    const media = mediaRef.current;
    if (!wrap || !clip || !media || reduced || !canObserve()) return undefined;

    clip.style.transition = 'none';
    media.style.transition = 'none';
    clip.style.clipPath = 'inset(100% 0 0 0)';
    media.style.transform = `scale(${START_SCALE})`;

    let done = 0;
    const show = () => {
      clip.style.transition = `clip-path ${DURATION}s ${EASE} ${delay}s`;
      media.style.transition = `transform ${DURATION}s ${EASE} ${delay}s`;
      clip.style.clipPath = 'inset(0 0 0 0)';
      media.style.transform = 'scale(1)';
      // Drop the clip once finished so it never interferes with overlays.
      done = window.setTimeout(() => {
        clip.style.clipPath = '';
        clip.style.transition = '';
      }, (DURATION + delay) * 1000 + 50);
    };
    const disconnect = observeInView(wrap, { threshold, once: true }, show);

    return () => {
      disconnect();
      window.clearTimeout(done);
      clip.style.transition = '';
      clip.style.clipPath = '';
      media.style.transition = '';
      media.style.transform = '';
    };
  }, [reduced, delay, threshold]);

  return (
    <Tag ref={wrapRef} className={className} style={style ? { ...S_WRAP, ...style } : S_WRAP} {...rest}>
      <span ref={clipRef} style={S_CLIP}>
        <span ref={mediaRef} style={S_MEDIA}>
          {children}
        </span>
      </span>
    </Tag>
  );
}
