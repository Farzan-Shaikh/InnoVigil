import ImageReveal from '../motion/ImageReveal.jsx';
import { portraitWidths } from '../../content/leadership.js';
import { publication } from '../../content/publication.js';
import { coverFactor, parseRatio, scaleSizes } from './sizes.js';

/**
 * Founder portrait from the supplied photographs. Responsive AVIF/WebP
 * sources and a controlled crop via object-position. Faces are never altered:
 * only cropping is applied. `publication.flags.portraitTreatment` chooses the
 * treatment: 'colour' shows the photographs as supplied; 'mono' applies a
 * reversible greyscale filter in CSS (the files keep full colour) that lifts
 * on hover for fine pointers.
 */
export default function Portrait({ portrait, sizes = '(min-width: 1024px) 40vw, 100vw', className = '', aspect = 'aspect-[4/5]', priority = false }) {
  const srcset = (ext) => portraitWidths.map((w) => `${portrait.base}-${w}.${ext} ${w}w`).join(', ');
  const mono = publication.flags.portraitTreatment === 'mono';
  // Both portraits are wider in proportion than the 4:5 frame: cover draws them past its width.
  const ratio = parseRatio(aspect);
  const drawnSizes = ratio ? scaleSizes(sizes, coverFactor(portrait.width, portrait.height, ratio[0], ratio[1])) : sizes;
  return (
    <ImageReveal
      data-treatment={mono ? 'mono' : 'colour'}
      className={`group/portrait relative bg-navy-800 light:bg-paper-200 ${aspect} ${className}`}
    >
      <picture>
        <source type="image/avif" srcSet={srcset('avif')} sizes={drawnSizes} />
        <source type="image/webp" srcSet={srcset('webp')} sizes={drawnSizes} />
        <img
          src={`${portrait.base}-800.webp`}
          width={portrait.width}
          height={portrait.height}
          alt={portrait.alt}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          style={{ '--op': portrait.objectPosition, '--op-m': portrait.mobileObjectPosition }}
          className={`h-full w-full object-cover object-[var(--op-m)] md:object-[var(--op)] ${
            mono ? 'grayscale-[1] contrast-[1.04] transition-[filter] duration-700 pointer-fine:group-hover/portrait:grayscale-0' : ''
          }`}
        />
      </picture>
    </ImageReveal>
  );
}
