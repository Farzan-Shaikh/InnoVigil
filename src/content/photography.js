// Photography manifest (Phase 2). Owner: Content & visual assets.
//
// Every photograph on the site is an illustrative stock or public-domain image
// unless `illustrative` is false and the client has supplied it. Illustrative
// photographs must never be described as InnoVigil projects or installations.
// Licence and attribution details are recorded here and in docs/PHOTO_CREDITS.md.
//
// Files: `${base}-${w}.avif` and `${base}-${w}.webp` for each w in photoWidths
// that does not exceed the master width (see scripts/optimize-photos.mjs).
//
// Shape of an entry:
// {
//   base: '/images/photos/<id>',
//   width, height,                 // master dimensions after crop
//   alt: 'Describes the image, not a claim about InnoVigil',
//   focal: '50% 50%',              // CSS object-position for crops
//   credit: { name, url },         // photographer / author
//   source: 'Unsplash' | 'Wikimedia Commons' | 'Openverse' | 'Client',
//   sourceUrl,                     // page the image was taken from
//   licence, licenceUrl,           // e.g. 'Unsplash License'
//   attributionRequired: boolean,  // true → credit must be shown on the site
//   illustrative: true,
// }

export const photoWidths = [640, 1024, 1600, 2200];

export const photos = {};

/** Photograph per solution id (src/content/solutions.js). */
export const solutionPhotos = {};

/** Photograph per industry id (src/content/industries.js). */
export const industryPhotos = {};

/** Feature photographs used by page sections. */
export const featurePhotos = {};

/** The manifest entry for an id, or null. */
export function getPhoto(id) {
  return (id && photos[id]) || null;
}
