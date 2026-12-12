import { brandConfig } from '../../brand/config.js';
import { wordmarkPaths } from '../../brand/emblem.js';
import { lockupLayout } from '../../brand/lockup.js';
import { BRAND_COLORS } from '../../brand/palette.js';
import Emblem, { EmblemShapes } from './Emblem.jsx';

const ORIGINAL_LOGO = { src: '/brand/original/innovigil-original-logo.jpeg', width: 1280, height: 640 };

const LOCKUP_COLORS = {
  flat: { color: 'currentColor', lens: BRAND_COLORS.signal },
  'mono-light': { color: BRAND_COLORS.paper, lens: BRAND_COLORS.paper },
  'mono-dark': { color: BRAND_COLORS.ink, lens: BRAND_COLORS.ink },
};

const LAYOUT = lockupLayout();
const LAYOUT_WITH_DESCRIPTOR = lockupLayout({ descriptor: true });

/**
 * InnoVigil logo. Scales purely with CSS height, e.g. className="h-8 w-auto".
 * variant: 'flat' | 'mono-light' | 'mono-dark' | 'monogram' | 'original'
 * When brandConfig.useRedesign is false every variant except 'monogram' renders the original logo.
 */
export default function Logo({ variant = 'flat', descriptor = false, className, title = 'InnoVigil Technologies', ...rest }) {
  // Reverting the redesign reverts every placement, including the compact mark,
  // so the original and the redesigned marks never appear together.
  const resolved = brandConfig.useRedesign === false ? 'original' : variant;

  if (resolved === 'original') {
    return (
      <img
        src={ORIGINAL_LOGO.src}
        width={ORIGINAL_LOGO.width}
        height={ORIGINAL_LOGO.height}
        alt={title}
        decoding="async"
        className={className}
        {...rest}
      />
    );
  }

  if (resolved === 'monogram') {
    return <Emblem tone="signal" title={title} className={className} {...rest} />;
  }

  const colors = LOCKUP_COLORS[resolved] ?? LOCKUP_COLORS.flat;
  const L = descriptor ? LAYOUT_WITH_DESCRIPTOR : LAYOUT;
  const vb = L.viewBox;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`${vb.x} ${vb.y} ${vb.width} ${vb.height}`}
      role="img"
      aria-label={title}
      focusable="false"
      className={className}
      {...rest}
    >
      <title>{title}</title>
      <g fill={colors.color}>
        <g transform={`translate(${L.emblem.x} ${L.emblem.y}) scale(${L.emblem.scale})`}>
          <EmblemShapes lens={colors.lens} />
        </g>
        <g transform={`translate(${L.wordmark.x} ${L.wordmark.y})`}>
          {wordmarkPaths.map((d) => (
            <path key={d} d={d} />
          ))}
        </g>
        {L.descriptor ? (
          <text
            x={L.descriptor.x}
            y={L.descriptor.y}
            fontSize={L.descriptor.fontSize}
            fontWeight={500}
            style={{ fontFamily: 'var(--font-mono)', letterSpacing: `${L.descriptor.letterSpacing}px` }}
          >
            {L.descriptor.text}
          </text>
        ) : null}
      </g>
    </svg>
  );
}
