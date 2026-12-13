/*
 * Brand switch.
 *
 * source: 'recreated'  the vector recreation of the client's logo (src/brand/crest.js,
 *                      src/brand/wordmark.js), pending client approval
 *         'original'   every <Logo> and <Emblem> placement, including the crest,
 *                      shows the client's untouched raster logo instead
 *                      (public/brand/original/innovigil-original-logo.jpeg)
 * approved: set to true once the client signs off the recreation.
 *
 * The Phase-1 key `useRedesign` is still honoured: useRedesign: false means 'original'.
 */
export const brandConfig = {
  source: 'recreated',
  approved: false,
  notes:
    'Vector recreation of the client logo (crest, InnoVigil wordmark, subtitle) pending client approval. ' +
    'Set source to "original" to show the supplied raster logo in every placement.',
};

/** Resolved logo source: 'recreated' or 'original'. */
export function brandSource(config = brandConfig) {
  if (config.useRedesign === false) return 'original';
  return config.source === 'original' ? 'original' : 'recreated';
}

/** The client's original logo, preserved byte-for-byte. */
export const ORIGINAL_LOGO = {
  src: '/brand/original/innovigil-original-logo.jpeg',
  width: 1280,
  height: 640,
  /** Region of the original artwork holding the full lockup and the crest (px). */
  lockup: { x: 35, y: 117, width: 1198, height: 392 },
};
