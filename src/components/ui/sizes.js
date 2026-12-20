/*
 * `sizes` for object-fit: cover crops. With `w` descriptors the browser picks a
 * file for the width given in `sizes`. When a frame is narrower in proportion
 * than the photograph (a 4:5 frame for a 3:2 photograph), cover scales the image
 * past the frame's width, so a `sizes` value equal to the frame width picks a
 * file that is then upscaled (measured: 0.64 source px per device px for the
 * Solutions hero on a 2× screen). These helpers scale `sizes` by that factor.
 */

/** How much wider than the frame a cover-fitted image is drawn: max(1, imageRatio / frameRatio). */
export function coverFactor(imageWidth, imageHeight, frameWidth, frameHeight) {
  if (!(imageWidth > 0 && imageHeight > 0 && frameWidth > 0 && frameHeight > 0)) return 1;
  return Math.max(1, imageWidth / imageHeight / (frameWidth / frameHeight));
}

/** Parses '4/5' or 'aspect-[4/5]' into [4, 5]; null when it is not a ratio. */
export function parseRatio(value) {
  const m = String(value ?? '').match(/(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)/);
  return m ? [Number(m[1]), Number(m[2])] : null;
}

/**
 * Multiplies the length of every entry in a `sizes` list by `factor`
 * (entries: an optional media condition, then a length; lengths may be calc()).
 * Returns the list unchanged for factors within 1 %.
 */
export function scaleSizes(sizes, factor) {
  if (!(factor > 1.01) || !sizes) return sizes;
  const f = Math.round(factor * 1000) / 1000;
  return sizes
    .split(',')
    .map((entry) => {
      const s = entry.trim();
      const m = s.match(/^(\(.*\))\s+(\S.*)$/);
      const [condition, length] = m ? [m[1], m[2]] : ['', s];
      const inner = length.replace(/^calc\((.*)\)$/, '$1');
      const scaled = `calc((${inner}) * ${f})`;
      return condition ? `${condition} ${scaled}` : scaled;
    })
    .join(', ');
}
