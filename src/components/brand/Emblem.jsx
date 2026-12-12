import { EMBLEM_VIEWBOX, emblemParts } from '../../brand/emblem.js';
import { BRAND_COLORS } from '../../brand/palette.js';

const LENS_BY_TONE = {
  signal: BRAND_COLORS.signal,
  mono: 'currentColor',
  gold: BRAND_COLORS.gold,
};

/** Shield, IV and lens in emblem viewBox units. Inherits fill from the parent. */
export function EmblemShapes({ lens = BRAND_COLORS.signal }) {
  const { cx, cy, r } = emblemParts.lens;
  return (
    <>
      <path d={emblemParts.shield} />
      <path d={emblemParts.letterI} />
      <path d={emblemParts.letterV} />
      <circle cx={cx} cy={cy} r={r} fill={lens} />
    </>
  );
}

/**
 * InnoVigil emblem (shield + IV + lens). Scales purely with CSS, e.g. className="h-8 w-auto".
 * tone: 'signal' (red lens), 'mono' (all currentColor), 'gold' (gold lens).
 */
export default function Emblem({ tone = 'signal', title, className, ...rest }) {
  const { width, height } = EMBLEM_VIEWBOX;
  const a11y = title ? { role: 'img', 'aria-label': title } : { 'aria-hidden': 'true' };
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`0 0 ${width} ${height}`}
      fill="currentColor"
      focusable="false"
      className={className}
      {...a11y}
      {...rest}
    >
      {title ? <title>{title}</title> : null}
      <EmblemShapes lens={LENS_BY_TONE[tone] ?? LENS_BY_TONE.signal} />
    </svg>
  );
}
