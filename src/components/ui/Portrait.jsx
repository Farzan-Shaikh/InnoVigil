import ImageReveal from '../motion/ImageReveal.jsx';
import { portraitWidths } from '../../content/leadership.js';
import { publication } from '../../content/publication.js';

/**
 * Founder portrait from the supplied photographs. Responsive AVIF/WebP
 * sources, controlled crop via object-position, and a reversible monochrome
 * treatment applied in CSS (the files keep full colour). Faces are never
 * altered: only cropping and a greyscale filter are applied.
 */
export default function Portrait({ portrait, sizes = '(min-width: 1024px) 40vw, 100vw', className = '', aspect = 'aspect-[4/5]', priority = false }) {
  const srcset = (ext) => portraitWidths.map((w) => `${portrait.base}-${w}.${ext} ${w}w`).join(', ');
  const mono = publication.flags.portraitTreatment === 'mono';
  return (
    <ImageReveal className={`group/portrait relative bg-graphite ${aspect} ${className}`}>
      <picture>
        <source type="image/avif" srcSet={srcset('avif')} sizes={sizes} />
        <source type="image/webp" srcSet={srcset('webp')} sizes={sizes} />
        <img
          src={`${portrait.base}-800.webp`}
          width={portrait.width}
          height={portrait.height}
          alt={portrait.alt}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          style={{ '--op': portrait.objectPosition, '--op-m': portrait.mobileObjectPosition }}
          className={`h-full w-full object-cover object-[var(--op-m)] transition-[filter] duration-700 md:object-[var(--op)] ${
            mono ? 'grayscale-[1] contrast-[1.04] pointer-fine:group-hover/portrait:grayscale-0' : ''
          }`}
        />
      </picture>
    </ImageReveal>
  );
}
