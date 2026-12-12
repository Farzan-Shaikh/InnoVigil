/*
 * Orb layouts per section. Sections opt in with data-orbs="<preset>".
 * Coordinates: x, y in -1..1 of the half viewport at the orb's depth
 * (x = 1 is the right edge), z is world depth (camera at z = 20),
 * s is the radius as a fraction of the viewport height at that depth.
 * Desktop uses five orbs; mobile uses the first three of its own list.
 */

export const ORB_COUNT_DESKTOP = 5;
export const ORB_COUNT_MOBILE = 3;

const desktop = {
  // Kept clear of the navigation band (y > 0.8) and the hero paragraph
  // (bottom left); the large orb sits behind the display headline.
  hero: [
    { x: -0.38, y: 0.18, z: -11, s: 0.34 },
    { x: 0.98, y: -0.86, z: -4, s: 0.14 },
    { x: 0.12, y: -1.08, z: -6, s: 0.12 },
    { x: 1.08, y: 0.48, z: -12, s: 0.11 },
    { x: -1.06, y: -0.12, z: -9, s: 0.08 },
  ],
  statement: [
    { x: 0.6, y: 0.1, z: -7, s: 0.36 },
    { x: 0.95, y: -0.5, z: -4, s: 0.17 },
    { x: 0.2, y: 0.75, z: -11, s: 0.12 },
    { x: -0.75, y: -0.75, z: -5, s: 0.12 },
    { x: -0.95, y: 0.55, z: -12, s: 0.08 },
  ],
  light: [
    { x: -0.42, y: 0.05, z: -6, s: 0.34 },
    { x: 0.1, y: -0.3, z: -4, s: 0.2 },
    { x: 0.66, y: 0.5, z: -9, s: 0.18 },
    { x: 0.9, y: -0.7, z: -3, s: 0.1 },
    { x: -0.9, y: 0.8, z: -11, s: 0.1 },
  ],
  split: [
    { x: 0.7, y: 0.25, z: -7, s: 0.3 },
    { x: 0.45, y: -0.55, z: -4, s: 0.18 },
    { x: 0.98, y: 0.8, z: -11, s: 0.12 },
    { x: -0.85, y: -0.8, z: -5, s: 0.1 },
    { x: -0.5, y: 0.9, z: -12, s: 0.07 },
  ],
  quiet: [
    { x: 0.95, y: 0.55, z: -10, s: 0.26 },
    { x: -0.95, y: -0.65, z: -6, s: 0.16 },
    { x: 0.6, y: -0.95, z: -12, s: 0.12 },
    { x: -0.7, y: 0.95, z: -13, s: 0.08 },
    { x: 0.1, y: 1.1, z: -14, s: 0.06 },
  ],
  finale: [
    { x: -0.05, y: -0.05, z: -7, s: 0.36 },
    { x: 0.5, y: 0.35, z: -4, s: 0.16 },
    { x: -0.62, y: -0.55, z: -5, s: 0.18 },
    { x: 0.82, y: -0.6, z: -10, s: 0.1 },
    { x: -0.88, y: 0.62, z: -12, s: 0.08 },
  ],
};

const mobile = {
  hero: [
    { x: 0.55, y: 0.5, z: -7, s: 0.2 },
    { x: -0.7, y: -0.35, z: -4, s: 0.13 },
    { x: 0.75, y: -0.75, z: -9, s: 0.1 },
  ],
  statement: [
    { x: 0.7, y: -0.2, z: -6, s: 0.22 },
    { x: -0.8, y: 0.55, z: -8, s: 0.12 },
    { x: 0.2, y: -0.85, z: -4, s: 0.09 },
  ],
  light: [
    { x: -0.3, y: 0.1, z: -6, s: 0.24 },
    { x: 0.55, y: -0.45, z: -4, s: 0.14 },
    { x: 0.7, y: 0.65, z: -9, s: 0.1 },
  ],
  split: [
    { x: 0.75, y: 0.35, z: -6, s: 0.2 },
    { x: -0.75, y: -0.55, z: -5, s: 0.12 },
    { x: 0.4, y: -0.9, z: -9, s: 0.09 },
  ],
  quiet: [
    { x: 0.95, y: 0.6, z: -9, s: 0.18 },
    { x: -0.95, y: -0.7, z: -6, s: 0.12 },
    { x: 0.5, y: -1, z: -11, s: 0.08 },
  ],
  finale: [
    { x: 0, y: 0, z: -6, s: 0.24 },
    { x: 0.6, y: 0.45, z: -4, s: 0.12 },
    { x: -0.6, y: -0.5, z: -5, s: 0.13 },
  ],
};

export function getPreset(name, isMobile) {
  const table = isMobile ? mobile : desktop;
  return table[name] || table.quiet;
}
