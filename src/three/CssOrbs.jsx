import { useEffect, useRef } from 'react';
import { useMediaQuery } from '../hooks/useMediaQuery.js';
import { useReducedMotion } from '../hooks/useReducedMotion.js';
import { getPreset } from './orbPresets.js';

/*
 * Navy-metal orbs painted with CSS gradients, laid out from the same presets
 * as the WebGL orbs (src/three/orbPresets.js) so the two line up when one
 * cross-fades into the other. Used by the static stage (no WebGL) and by the
 * startup sequence before the WebGL stage has drawn its first frames.
 * No three.js import: this stays in the entry chunk.
 */

// Shading of a metal sphere lit from the upper left: a small specular, a thin
// warm glint at the lower right, and a navy body that darkens away from the
// light and picks up a cool reflected rim on the far (lower right) edge only.
// Kept as dim as the WebGL orbs (src/three/Orbs.jsx): a soft specular, no glow.
const ORB_BACKGROUND = [
  'radial-gradient(circle at 33% 26%, rgb(196 214 240 / 0.17) 0%, rgb(150 182 224 / 0.06) 7%, rgb(150 182 224 / 0) 17%)',
  'radial-gradient(ellipse 30% 6% at 64% 89%, rgb(229 199 125 / 0.09) 0%, rgb(229 199 125 / 0) 100%)',
  'radial-gradient(circle at 34% 28%, #1f4170 0%, #132f55 14%, #0b203c 36%, #081a32 58%, #0a1e3a 72%, #102b50 81%, #0b213f 86%)',
].join(', ');

const DRIFT = [
  ['1.6vw', '-1.4lvh', 13000],
  ['-1.4vw', '1.2lvh', 11000],
  ['1.1vw', '1.6lvh', 15000],
];

/**
 * @param {{ preset?: string, drift?: boolean, limit?: number, className?: string }} props
 *   drift: a slow float (skipped with reduced motion); limit: at most this many
 *   orbs, in preset order (the presets list at most three, see orbPresets.js)
 */
export default function CssOrbs({ preset = 'hero', drift = false, limit = 3, className = '' }) {
  const isMobile = useMediaQuery('(max-width: 767px)');
  const reduced = useReducedMotion();
  const refs = useRef([]);
  const orbs = getPreset(preset, isMobile).slice(0, limit);

  useEffect(() => {
    if (!drift || reduced) return undefined;
    const animations = refs.current.filter(Boolean).map((el, i) => {
      const [dx, dy, duration] = DRIFT[i % DRIFT.length];
      return el.animate([{ transform: 'translate3d(0, 0, 0)' }, { transform: `translate3d(${dx}, ${dy}, 0)` }], {
        duration,
        direction: 'alternate',
        iterations: Infinity,
        easing: 'ease-in-out',
      });
    });
    return () => animations.forEach((a) => a.cancel());
  }, [drift, reduced, isMobile, preset]);

  return (
    <div aria-hidden="true" className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}>
      {orbs.map((o, i) => {
        const r = o.s * 100; // radius in lvh
        return (
          <span
            key={`${preset}-${i}`}
            ref={(el) => {
              refs.current[i] = el;
            }}
            className="absolute rounded-full"
            style={{
              left: `calc(${(o.x + 1) * 50}vw - ${r}lvh)`,
              top: `calc(${(1 - o.y) * 50}lvh - ${r}lvh)`,
              width: `${2 * r}lvh`,
              height: `${2 * r}lvh`,
              background: ORB_BACKGROUND,
            }}
          />
        );
      })}
    </div>
  );
}
