import ImageReveal from '../motion/ImageReveal.jsx';
import { getPhoto, widthsFor } from '../../content/photography.js';
import { coverFactor, parseRatio, scaleSizes } from './sizes.js';

const ASPECTS = {
  '4/5': 'aspect-[4/5]',
  '4/3': 'aspect-[4/3]',
  '3/2': 'aspect-[3/2]',
  '16/9': 'aspect-video',
  '1/1': 'aspect-square',
};

/**
 * Photograph from the manifest (src/content/photography.js, PHASE2_DIRECTION §6.2).
 *
 * - <picture> with AVIF and WebP sources for every manifest width up to the
 *   master width; `sizes` describes the frame width, and is scaled here by the
 *   cover crop of `aspect` (./sizes.js), so the browser picks a file for the
 *   width the image is actually drawn at. A frame whose ratio changes at a
 *   breakpoint (a className such as lg:aspect-[4/5]) passes `sizes` for the
 *   drawn width at that breakpoint itself.
 * - The crop follows the entry's `focal` point (CSS object-position).
 * - Lazy unless `priority` (then eager with high fetch priority).
 * - `aspect`: '4/5' | '4/3' | '3/2' | '16/9' | '1/1' | 'natural' (the master's ratio).
 * - `reveal` wipes the image in once (ImageReveal); off for above-the-fold use.
 *
 * Renders nothing when the id has no manifest entry, so a missing photograph
 * never leaves an empty frame on the page.
 */
export default function Photo({
  id,
  sizes = '100vw',
  aspect = '3/2',
  priority = false,
  reveal = true,
  alt,
  focal,
  className = '',
  imgClassName = '',
}) {
  const photo = getPhoto(id);
  if (!photo) return null;

  const widths = widthsFor(photo);
  const srcSet = (ext) => widths.map((w) => `${photo.base}-${w}.${ext} ${w}w`).join(', ');
  const fallback = widths.filter((w) => w <= 1024).pop() ?? widths[0];
  const ratio = aspect === 'natural' ? null : parseRatio(aspect);
  const drawnSizes = ratio ? scaleSizes(sizes, coverFactor(photo.width, photo.height, ratio[0], ratio[1])) : sizes;

  const ratioClass = ASPECTS[aspect] || '';
  const ratioStyle = ratioClass ? undefined : { aspectRatio: aspect === 'natural' ? `${photo.width} / ${photo.height}` : aspect };
  const frame = `relative overflow-hidden bg-navy-800 light:bg-paper-200 ${ratioClass} ${className}`;

  const picture = (
    <picture>
      <source type="image/avif" srcSet={srcSet('avif')} sizes={drawnSizes} />
      <source type="image/webp" srcSet={srcSet('webp')} sizes={drawnSizes} />
      <img
        src={`${photo.base}-${fallback}.webp`}
        width={photo.width}
        height={photo.height}
        alt={alt ?? photo.alt ?? ''}
        loading={priority ? 'eager' : 'lazy'}
        fetchPriority={priority ? 'high' : undefined}
        decoding="async"
        style={{ objectPosition: focal ?? photo.focal ?? '50% 50%' }}
        className={`h-full w-full object-cover ${imgClassName}`}
      />
    </picture>
  );

  if (reveal && !priority) {
    return (
      <ImageReveal className={frame} style={ratioStyle} data-photo={id}>
        {picture}
      </ImageReveal>
    );
  }
  return (
    <div className={frame} style={ratioStyle} data-photo={id}>
      {picture}
    </div>
  );
}
