import { useId } from 'react';
import { ORIGINAL_LOGO, brandSource } from '../../brand/config.js';
import { lockupScene } from '../../brand/scene.js';
import Emblem from './Emblem.jsx';
import { safeId, sceneToReact } from './sceneToReact.js';

// Lockup variants and the colour scheme each one uses. 'flat' is the Phase-1 name of 'on-dark'.
const SCHEMES = {
  primary: 'on-light',
  'on-light': 'on-light',
  'on-dark': 'on-dark',
  'mono-light': 'mono-light',
  'mono-dark': 'mono-dark',
  flat: 'on-dark',
};

/**
 * InnoVigil logo, recreated from the client's original (crest, gold divider,
 * "InnoVigil" wordmark, optional subtitle). Scales purely with CSS height, e.g.
 * className="h-10 w-auto".
 *
 * variant   'primary' | 'on-light'   full colour for light backgrounds
 *           'on-dark'                full colour for navy: light "Inno", lighter royal "Vigil"
 *           'mono-light' | 'mono-dark'   one colour (#F7F8FC / #101B2E)
 *           'crest'                  the emblem alone
 *           'original'               the client's untouched raster logo
 *           Phase-1 aliases: 'flat' = 'on-dark', 'monogram' = 'crest'
 * subtitle  true: full lockup with "TECHNOLOGIES PRIVATE LIMITED" and gold rules (use at 160 px tall or more);
 *           false (default): compact lockup for navigation (legible from 32 px, made for 36-44 px)
 * title     accessible name (role="img"); pass title="" for a decorative logo (aria-hidden)
 *
 * With brandConfig.source 'original' every variant shows the original raster logo.
 */
export default function Logo({ variant = 'primary', subtitle = false, className, title = 'InnoVigil Technologies', ...rest }) {
  const id = safeId(useId());
  const v = variant === 'monogram' ? 'crest' : variant;
  const a11y = title ? { role: 'img', 'aria-label': title } : { 'aria-hidden': 'true' };

  if (v === 'original') {
    return (
      <img
        src={ORIGINAL_LOGO.src}
        width={ORIGINAL_LOGO.width}
        height={ORIGINAL_LOGO.height}
        alt={title || ''}
        decoding="async"
        className={className}
        {...rest}
      />
    );
  }

  if (v === 'crest') return <Emblem title={title || undefined} className={className} {...rest} />;

  if (brandSource() === 'original') {
    // The untouched raster, cropped to the lockup region so layouts keep their proportions.
    const r = ORIGINAL_LOGO.lockup;
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox={`${r.x} ${r.y} ${r.width} ${r.height}`}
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

  const scene = lockupScene({ scheme: SCHEMES[v] ?? SCHEMES.primary, subtitle: Boolean(subtitle), id });
  const vb = scene.viewBox;
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`0 0 ${vb.width} ${vb.height}`}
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
