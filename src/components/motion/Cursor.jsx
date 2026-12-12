import { useEffect, useRef } from 'react';
import { useMediaQuery } from '../../hooks/useMediaQuery.js';
import { useReducedMotion } from '../../hooks/useReducedMotion.js';

/*
 * Red ring + dot that trail the native cursor (which stays visible).
 * Rendered only for fine hover-capable pointers without reduced motion.
 * Movement is written straight to transforms inside one rAF loop that pauses
 * once the ring has caught up with an idle pointer.
 */

const LINK_SELECTOR = 'a, button, [role="button"], input, textarea, select, label, [data-cursor="link"]';
const LERP = 0.18; // per 60 Hz frame
const RING = 34;
const RING_LINK = Math.round(RING * 1.7);
const RING_LABEL = 84;
const SIGNAL = 'var(--color-signal, #e50920)';
const EASE = 'cubic-bezier(0.16, 1, 0.3, 1)';

const S_ROOT = {
  position: 'fixed',
  left: 0,
  top: 0,
  width: 0,
  height: 0,
  zIndex: 90,
  pointerEvents: 'none',
  opacity: 0,
  transition: 'opacity 0.25s ease',
};
const S_FOLLOW = { position: 'absolute', left: 0, top: 0, willChange: 'transform' };
const S_RING = {
  position: 'absolute',
  left: 0,
  top: 0,
  width: RING,
  height: RING,
  transform: 'translate(-50%, -50%)',
  border: `1px solid ${SIGNAL}`,
  borderRadius: '50%',
  boxSizing: 'border-box',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  backgroundColor: 'transparent',
  transition: `width 0.45s ${EASE}, height 0.45s ${EASE}, background-color 0.3s ease`,
};
// Labelled state gets a dark fill so the label stays legible over any content.
const LABEL_FILL = 'rgb(17 18 16 / 0.82)';
const S_LABEL = {
  fontFamily: 'var(--font-mono, ui-monospace, monospace)',
  fontSize: 10,
  lineHeight: 1,
  letterSpacing: '0.12em',
  textTransform: 'uppercase',
  whiteSpace: 'nowrap',
  color: 'var(--color-paper, #f5f5f2)',
  opacity: 0,
  transition: 'opacity 0.2s ease',
};
const S_DOT = {
  position: 'absolute',
  left: -2,
  top: -2,
  width: 4,
  height: 4,
  borderRadius: '50%',
  background: SIGNAL,
  transition: `transform 0.35s ${EASE}`,
};

function resolveState(target) {
  const el = target instanceof Element ? target : null;
  if (!el) return { kind: 'default', label: '' };
  if (el.closest('[data-cursor="hide"]')) return { kind: 'hide', label: '' };
  const hit = el.closest(`[data-cursor-label], ${LINK_SELECTOR}`);
  if (!hit) return { kind: 'default', label: '' };
  const label = hit.getAttribute('data-cursor-label');
  if (label) return { kind: 'label', label };
  // A plain link nested inside a labelled block still shows the label.
  const labelled = hit.closest('[data-cursor-label]');
  if (labelled) return { kind: 'label', label: labelled.getAttribute('data-cursor-label') || '' };
  return { kind: 'link', label: '' };
}

function CursorLayer() {
  const rootRef = useRef(null);
  const ringFollowRef = useRef(null);
  const dotFollowRef = useRef(null);
  const ringRef = useRef(null);
  const dotRef = useRef(null);
  const labelRef = useRef(null);

  useEffect(() => {
    const root = rootRef.current;
    const ringFollow = ringFollowRef.current;
    const dotFollow = dotFollowRef.current;
    const ring = ringRef.current;
    const dot = dotRef.current;
    const label = labelRef.current;
    if (!root || !ringFollow || !dotFollow || !ring || !dot || !label) return undefined;

    let mx = 0;
    let my = 0;
    let rx = 0;
    let ry = 0;
    let raf = 0;
    let last = 0;
    let seen = false;
    let visible = false;
    let kind = 'default';
    let labelText = '';

    const setVisible = (on) => {
      if (visible === on) return;
      visible = on;
      root.style.opacity = on && kind !== 'hide' ? '1' : '0';
    };

    const applyKind = (next, text) => {
      if (next === kind && text === labelText) return;
      kind = next;
      labelText = text;
      const size = next === 'label' ? RING_LABEL : next === 'link' ? RING_LINK : RING;
      ring.style.width = `${size}px`;
      ring.style.height = `${size}px`;
      ring.style.backgroundColor = next === 'label' ? LABEL_FILL : '';
      dot.style.transform = next === 'link' ? 'scale(0.5)' : next === 'label' ? 'scale(0)' : '';
      if (next === 'label') label.textContent = text;
      label.style.opacity = next === 'label' ? '1' : '0';
      root.style.opacity = visible && next !== 'hide' ? '1' : '0';
      root.dataset.state = next;
    };

    const loop = (now) => {
      raf = 0;
      const dt = last ? Math.min(64, now - last) : 16.667;
      last = now;
      const k = 1 - Math.pow(1 - LERP, dt / 16.667);
      rx += (mx - rx) * k;
      ry += (my - ry) * k;
      const converged = Math.abs(mx - rx) < 0.1 && Math.abs(my - ry) < 0.1;
      if (converged) {
        rx = mx;
        ry = my;
      }
      dotFollow.style.transform = `translate3d(${mx}px, ${my}px, 0)`;
      ringFollow.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;
      if (converged) {
        last = 0; // pause until the pointer moves again
        return;
      }
      raf = requestAnimationFrame(loop);
    };
    const wake = () => {
      if (!raf) raf = requestAnimationFrame(loop);
    };

    const onMove = (e) => {
      if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      mx = e.clientX;
      my = e.clientY;
      if (!seen) {
        seen = true;
        rx = mx;
        ry = my;
        const first = resolveState(e.target);
        applyKind(first.kind, first.label);
      }
      setVisible(true);
      wake();
    };
    const onOver = (e) => {
      const next = resolveState(e.target);
      applyKind(next.kind, next.label);
    };
    const onLeave = () => setVisible(false);

    const html = document.documentElement;
    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerover', onOver, { passive: true });
    html.addEventListener('mouseleave', onLeave);
    window.addEventListener('blur', onLeave);

    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerover', onOver);
      html.removeEventListener('mouseleave', onLeave);
      window.removeEventListener('blur', onLeave);
    };
  }, []);

  return (
    <div ref={rootRef} aria-hidden="true" data-cursor-root="" data-state="default" style={S_ROOT}>
      <div ref={ringFollowRef} style={S_FOLLOW}>
        <div ref={ringRef} style={S_RING}>
          <span ref={labelRef} style={S_LABEL} />
        </div>
      </div>
      <div ref={dotFollowRef} style={S_FOLLOW}>
        <div ref={dotRef} style={S_DOT} />
      </div>
    </div>
  );
}

/** Custom cursor overlay. Renders nothing on touch / coarse pointers or with reduced motion. */
export default function Cursor() {
  const fine = useMediaQuery('(hover: hover) and (pointer: fine)');
  const reduced = useReducedMotion();
  if (!fine || reduced) return null;
  return <CursorLayer />;
}
