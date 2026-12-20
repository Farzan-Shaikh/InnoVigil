/*
 * Anchor options for the camera slots on the home page (owner: 3D/Motion).
 * Plain data, no three.js import: the home page imports this from the entry
 * chunk. Keys are documented in ./anchors.js and docs/MODEL_NOTES.md.
 *
 * Slot contract (owner: layout, src/components/home/HomeHero.jsx and HomeStatement.jsx):
 *   home-hero       3:2 box on every breakpoint. Phones (< 768 px): upper right, from
 *                   18 % of the viewport width to its right edge, above the headline, at
 *                   most 31 % of the viewport height (the camera's silhouette sits at
 *                   ~58–60 % of the width, lens toward the headline). Tablets: right-aligned
 *                   above the copy, at most 34 % of the viewport height. Desktop (≥ 1024 px):
 *                   the right half of the 12-column shell, vertically centred beside
 *                   the headline group, which sits on the left (lens should face it).
 *                   Phone landscape (`short:`): beside the headline on the right.
 *   home-statement  square box, desktop only, left four columns of the statement section.
 *
 * Poses are as seen by the visitor: the rig adds the perspective's view angle
 * (cameraRig.viewYaw), so a pose reads the same at every viewport width.
 * `entrance`: offset of the hand-over pose. The pre-rendered still shows
 * rest + entrance; the live camera turns from there into the rest pose.
 * Changing a pose, fill, offset or entrance here needs `npm run render:fallback`.
 */

export const HERO_CAMERA = {
  // Three-quarter view, lens turned inward toward the headline on the left.
  yaw: -2.36,
  pitch: -0.14,
  fill: 1,
  offsetX: 0.02,
  light: 0.2,
  entrance: { yaw: 0.3, pitch: 0.06 },
  mobile: { yaw: -2.5, pitch: -0.2, fill: 0.95, offsetX: 0.012, offsetY: 0, entrance: { yaw: 0.28, pitch: 0.05 } },
};

export const STATEMENT_CAMERA = { yaw: -1.05, pitch: -0.08, fill: 0.88, light: 0.85 };
