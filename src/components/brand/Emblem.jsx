import { useId } from 'react';
import { ORIGINAL_LOGO, brandSource } from '../../brand/config.js';
import { CREST_ORIGIN, CREST_VIEWBOX, crestPartsSmall } from '../../brand/crest.js';
import { crestScene } from '../../brand/scene.js';
import { safeId, sceneToReact } from './sceneToReact.js';

// Phase-1 tone names ('signal', 'gold') map onto the full-colour crest.
const PAINTS = { full: 'full', flat: 'flat', mono: 'mono', signal: 'full', gold: 'full' };

/**
 * The InnoVigil crest: shield, CCTV camera, IV monogram and orbital ring,
 * recreated from the client's original logo (src/brand/crest.js).
 *
 * tone   'full' (default, metal and facet gradients) | 'flat' (solid colours) |
 *        'mono' (one colour: `color`, default currentColor)
 * small  use the small master for 32 px and below (heavier border and IV, simplified camera)
 * title  accessible name; without it the crest is decorative (aria-hidden)
 *
 * Sized by CSS only, e.g. className="h-10 w-auto". With brandConfig.source 'original'
 * it shows the crest region of the client's untouched raster logo instead.
 */
export default function Emblem({ title, className, tone = 'full', small = false, color, ...rest }) {
  const id = safeId(useId());
  const a11y = title ? { role: 'img', 'aria-label': title } : { 'aria-hidden': 'true' };
  const { width, height } = CREST_VIEWBOX;

  if (brandSource() === 'original') {
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox={`${CREST_ORIGIN.x} ${CREST_ORIGIN.y} ${width} ${height}`}
        focusable="false"
        className={className}
        {...a11y}
        {...rest}
      >
        {title ? <title>{title}</title> : null}
        <image href={ORIGINAL_LOGO.src} width={ORIGINAL_LOGO.width} height={ORIGINAL_LOGO.height} />
      </svg>
    );
  }

  const paint = PAINTS[tone] ?? 'full';
  const scene = crestScene({
    paint: small && paint === 'full' ? 'flat' : paint,
    color: color ?? 'currentColor',
    id,
    ...(small ? { parts: crestPartsSmall } : {}),
  });
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`0 0 ${width} ${height}`}
      focusable="false"
      className={className}
      {...a11y}
      {...rest}
    >
      {title ? <title>{title}</title> : null}
      <defs>{sceneToReact(scene.defs, 'd')}</defs>
      {sceneToReact(scene.body, 'b')}
    </svg>
  );
}
