/*
 * Orb layouts per section. Sections opt in with data-orbs="<preset>" (the
 * Section component's `orbs` prop); the preset of the section at the viewport
 * centre applies. Names and intended use (see docs/MODEL_NOTES.md):
 *
 *   hero       home hero: large orb behind the headline, small ones at the edges
 *   statement  dark editorial section or interior page hero (large orb on the left)
 *   split      dark two-column section (large orb on the right)
 *   light      frosted off-white section (orbs only read as soft shapes)
 *   quiet      dark section with dense text: orbs pushed to the edges
 *   finale     closing call to action and the 404 (orb behind the centred heading)
 *   interior   interior pages: two or three small orbs near the edges
 *   off        no orbs: they drift out and fade, and the stage may stop rendering
 *
 * Coordinates: x, y in -1..1 of the half viewport at the orb's depth
 * (x = 1 is the right edge, y = 1 the top edge), z is world depth (camera at
 * z = 20), s is the radius as a fraction of the viewport height at that depth.
 * An orb's radius in y units is about 2s, in x units 2s / aspect.
 *
 * Header band: the top ~11 % of the viewport (y > 0.78). The noise deformation
 * can stretch an orb by ~40 %, so every orb satisfies y + 2.8s <= 0.8 or sits
 * mostly beyond a side edge: no highlight sits behind the logo or the navigation.
 *
 * Desktop uses five orbs, phones three. A preset may list fewer: the remaining
 * orbs drift outward and fade until a preset needs them again.
 */

export const ORB_COUNT_DESKTOP = 5;
export const ORB_COUNT_MOBILE = 3;

const desktop = {
  hero: [
    { x: -0.24, y: -0.02, z: -11, s: 0.27 },
    { x: 0.98, y: -0.86, z: -4, s: 0.14 },
    { x: 0.5, y: -1.12, z: -6, s: 0.12 },
    { x: 1.08, y: 0.42, z: -12, s: 0.11 },
    { x: -1.06, y: -0.12, z: -9, s: 0.08 },
  ],
  statement: [
    { x: -0.62, y: -0.1, z: -9, s: 0.3 },
    { x: 1.02, y: -0.62, z: -4, s: 0.14 },
    { x: 0.35, y: 0.5, z: -12, s: 0.08 },
    { x: -0.2, y: -0.98, z: -5, s: 0.1 },
    { x: -1.02, y: 0.6, z: -13, s: 0.07 },
  ],
  split: [
    { x: 0.72, y: -0.02, z: -7, s: 0.28 },
    { x: 0.45, y: -0.6, z: -4, s: 0.16 },
    { x: 1.04, y: 0.5, z: -11, s: 0.1 },
    { x: -0.88, y: -0.8, z: -5, s: 0.1 },
    { x: -1.02, y: 0.4, z: -12, s: 0.07 },
  ],
  light: [
    { x: -0.42, y: -0.18, z: -6, s: 0.34 },
    { x: 0.1, y: -0.3, z: -4, s: 0.2 },
    { x: 0.66, y: 0.26, z: -9, s: 0.18 },
    { x: 0.9, y: -0.7, z: -3, s: 0.1 },
    { x: -0.9, y: 0.48, z: -11, s: 0.1 },
  ],
  quiet: [
    { x: 1.0, y: 0.1, z: -10, s: 0.24 },
    { x: -0.95, y: -0.65, z: -6, s: 0.16 },
    { x: 0.6, y: -0.95, z: -12, s: 0.12 },
    { x: -1.02, y: 0.45, z: -13, s: 0.08 },
    { x: 0.25, y: -1.15, z: -14, s: 0.06 },
  ],
  finale: [
    { x: -0.05, y: -0.15, z: -7, s: 0.33 },
    { x: 0.5, y: 0.3, z: -4, s: 0.16 },
    { x: -0.62, y: -0.55, z: -5, s: 0.18 },
    { x: 0.82, y: -0.6, z: -10, s: 0.1 },
    { x: -0.88, y: 0.5, z: -12, s: 0.08 },
  ],
  interior: [
    { x: 1.02, y: 0.3, z: -9, s: 0.13 },
    { x: -1.0, y: -0.55, z: -7, s: 0.1 },
    { x: 0.78, y: -1.02, z: -11, s: 0.08 },
  ],
  off: [],
};

const mobile = {
  hero: [
    { x: 0.62, y: 0.26, z: -7, s: 0.18 },
    { x: -0.85, y: -0.3, z: -4, s: 0.12 },
    { x: 0.95, y: -0.82, z: -9, s: 0.09 },
  ],
  statement: [
    { x: 0.92, y: 0.1, z: -6, s: 0.2 },
    { x: -0.8, y: 0.42, z: -8, s: 0.12 },
    { x: 0.3, y: -0.95, z: -4, s: 0.09 },
  ],
  split: [
    { x: 0.85, y: 0.2, z: -6, s: 0.19 },
    { x: -0.9, y: -0.55, z: -5, s: 0.12 },
    { x: 0.4, y: -0.9, z: -9, s: 0.09 },
  ],
  light: [
    { x: -0.3, y: 0.1, z: -6, s: 0.24 },
    { x: 0.55, y: -0.45, z: -4, s: 0.14 },
    { x: 0.7, y: 0.5, z: -9, s: 0.1 },
  ],
  quiet: [
    { x: 1.0, y: 0.28, z: -9, s: 0.17 },
    { x: -0.95, y: -0.7, z: -6, s: 0.12 },
    { x: 0.5, y: -1, z: -11, s: 0.08 },
  ],
  finale: [
    { x: 0, y: 0, z: -6, s: 0.24 },
    { x: 0.8, y: 0.42, z: -4, s: 0.12 },
    { x: -0.85, y: -0.5, z: -5, s: 0.13 },
  ],
  interior: [
    { x: 1.0, y: 0.25, z: -8, s: 0.12 },
    { x: -1.02, y: -0.62, z: -6, s: 0.09 },
  ],
  off: [],
};

/** Preset names accepted by data-orbs. Unknown names fall back to 'quiet'. */
export const ORB_PRESETS = Object.keys(desktop);

export function getPreset(name, isMobile) {
  const table = isMobile ? mobile : desktop;
  return table[name] || table.quiet;
}
