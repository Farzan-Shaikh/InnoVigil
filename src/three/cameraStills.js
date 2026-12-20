/*
 * Pre-rendered stills of the supplied camera model, one set per camera slot
 * (owner: 3D/Motion). Plain data, no three.js import: CameraSlot reads it from
 * the entry chunk, scripts/render-camera-fallback.mjs renders from it.
 *
 * Each still is rendered for its slot's anchor options at the hand-over pose
 * (rest + `entrance`), through the live stage's perspective at a reference
 * viewport, with the slot box as the frame. The live model's first frames are
 * the same picture, so the cross-fade has no jump, flash or double image.
 * Regenerate with `npm run render:fallback` after any pose, framing,
 * material, light or slot-layout change.
 *
 *   sources   art-directed variants (<source media>): the phone still uses the
 *             `mobile` options, exactly where the stage applies them (< 768 px)
 *   viewport  reference viewport the still is rendered for (CSS px)
 *   focus     render with the slot centred vertically (where the camera rests
 *             once the page has scrolled the slot to the viewport centre)
 *   priority  above the fold: eager, high fetch priority (otherwise lazy)
 */

/** Cross-fade from the still to the live model (ms). The rig holds the hand-over pose this long. */
export const STILL_FADE_MS = 450;

const set = (name, sizes, [w, h]) => ({
  files: sizes.map((width) => ({ file: `camera-fallback-${name}-${width}.webp`, width, height: Math.round((width * h) / w) })),
  width: sizes[sizes.length - 1],
  height: Math.round((sizes[sizes.length - 1] * h) / w),
});

export const CAMERA_STILLS = {
  'home-hero': {
    priority: true,
    sources: [
      {
        media: '(max-width: 767px)',
        mobile: true,
        viewport: { width: 390, height: 844 },
        // The phone slot is min(82vw, 46.5svh) wide (src/components/home/HomeHero.jsx).
        sizes: '(orientation: landscape) 40vw, 82vw',
        ...set('hero-phone', [600, 1200], [3, 2]),
      },
    ],
    default: {
      viewport: { width: 1536, height: 776 },
      sizes: '(min-width: 1760px) 800px, (min-width: 1024px) 46vw, (max-height: 500px) 40vw, 68vw',
      ...set('hero', [900, 1800], [3, 2]),
    },
  },
  'home-statement': {
    priority: false,
    default: {
      viewport: { width: 1536, height: 776 },
      focus: true,
      sizes: '(min-width: 1760px) 540px, (min-width: 1024px) 31vw, 100vw',
      ...set('statement', [600, 1200], [1, 1]),
    },
  },
};

/** URL of a still file (public/images). */
export const stillUrl = (file) => `/images/${file}`;

/** srcset string for a still variant. */
export const stillSrcSet = (variant) => variant.files.map((f) => `${stillUrl(f.file)} ${f.width}w`).join(', ');
