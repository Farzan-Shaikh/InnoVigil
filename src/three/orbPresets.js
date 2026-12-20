/*
 * Orb layouts per section. Sections opt in with data-orbs="<preset>" (the
 * Section component's `orbs` prop); the preset of the section at the viewport
 * centre applies. Names and intended use (see docs/MODEL_NOTES.md):
 *
 *   hero       home hero: two orbs low in the corners (desktop), one at the
 *              bottom-right corner (phones); nothing behind the headline, the
 *              actions or the camera
 *   statement  dark editorial section or interior page hero: orbs at the side edges
 *   split      dark two-column section: one orb past the right edge, one low left
 *   light      frosted off-white, photo-heavy section: one soft shape at the right edge
 *   quiet      dark section with dense text: orbs at the edges (also the fallback name)
 *   finale     closing call to action and the 404: orbs at the edges, the centred
 *              heading stays clear
 *   interior   interior pages: two small orbs at the edges
 *   off        no orbs: they drift out and fade, and the stage may stop rendering
 *
 * Coordinates: x, y in -1..1 of the half viewport at the orb's depth
 * (x = 1 is the right edge, y = 1 the top edge), z is world depth (camera at
 * z = 20), s is the radius as a fraction of the viewport height at that depth.
 * An orb's radius in y units is about 2s, in x units 2s / aspect.
 *
 * Header band: the top ~11 % of the viewport (y > 0.78). The noise deformation
 * can stretch an orb by ~40 %, so every orb satisfies y + 2.8s <= 0.8 or sits
 * mostly beyond a side edge (|x| >= 1): no highlight behind the logo or the
 * navigation. orbPresets.test.js checks this and the hero's clear zones.
 *
 * Desktop draws up to three orbs, phones two. A preset may list fewer: the
 * others drift outward and fade until a preset needs them again.
 */

export const ORB_COUNT_DESKTOP = 3;
export const ORB_COUNT_MOBILE = 2;

const desktop = {
  hero: [
    { x: 1.02, y: -1.08, z: -5, s: 0.15 },
    { x: -1.0, y: -1.04, z: -9, s: 0.1 },
  ],
  statement: [
    { x: 1.06, y: -0.55, z: -6, s: 0.16 },
    { x: -1.04, y: 0.5, z: -12, s: 0.07 },
  ],
  split: [
    { x: 1.08, y: 0.08, z: -7, s: 0.2 },
    { x: -1.02, y: -0.9, z: -6, s: 0.09 },
  ],
  light: [{ x: 1.06, y: -0.25, z: -8, s: 0.2 }],
  quiet: [
    { x: 1.05, y: 0.15, z: -10, s: 0.16 },
    { x: -1.02, y: -0.78, z: -7, s: 0.1 },
  ],
  finale: [
    { x: 1.02, y: -0.62, z: -6, s: 0.17 },
    { x: -1.04, y: 0.38, z: -10, s: 0.09 },
    { x: 0.5, y: -1.12, z: -12, s: 0.08 },
  ],
  interior: [
    { x: 1.04, y: 0.3, z: -9, s: 0.12 },
    { x: -1.02, y: -0.6, z: -7, s: 0.09 },
  ],
  off: [],
};

const mobile = {
  hero: [{ x: 1.1, y: -0.96, z: -7, s: 0.1 }],
  statement: [
    { x: 1.08, y: 0.3, z: -7, s: 0.11 },
    { x: -1.1, y: -0.75, z: -9, s: 0.08 },
  ],
  split: [
    { x: 1.1, y: 0.05, z: -6, s: 0.12 },
    { x: -1.08, y: -0.8, z: -8, s: 0.08 },
  ],
  light: [{ x: 1.1, y: -0.35, z: -8, s: 0.14 }],
  quiet: [
    { x: 1.1, y: 0.3, z: -9, s: 0.11 },
    { x: -1.08, y: -0.72, z: -7, s: 0.08 },
  ],
  finale: [
    { x: 1.08, y: -0.55, z: -6, s: 0.12 },
    { x: -1.08, y: 0.4, z: -8, s: 0.08 },
  ],
  interior: [
    { x: 1.1, y: 0.28, z: -8, s: 0.1 },
    { x: -1.1, y: -0.62, z: -6, s: 0.07 },
  ],
  off: [],
};

/** Preset names accepted by data-orbs. Unknown names fall back to 'quiet'. */
export const ORB_PRESETS = Object.keys(desktop);

export function getPreset(name, isMobile) {
  const table = isMobile ? mobile : desktop;
  return table[name] || table.quiet;
}
