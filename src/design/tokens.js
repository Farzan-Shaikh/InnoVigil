// JavaScript mirror of src/styles/tokens.css for three.js materials, shaders and GSAP.
// Keep the two files in sync (src/design/tokens.test.js checks the shared values).

export const colors = {
  // Surfaces
  navy975: '#040e1f',
  navy950: '#06152e', // page background
  navy900: '#091f3e',
  navy800: '#0d2a52',
  navy700: '#10376b', // corporate blue (logo shield)
  // Blues
  blue600: '#0a65b0',
  blue500: '#0875c9', // royal blue
  blue300: '#6bb3ee',
  // Golds
  gold700: '#8a6a1c',
  gold600: '#b8892a',
  gold500: '#d4a437', // metallic gold
  gold300: '#e5c77d', // champagne
  // Neutrals
  paper: '#f7f8fc',
  ink: '#101b2e',
  slate300: '#a7b4c7',
  slate400: '#8c9db5',
  slate600: '#55667f',
  danger: '#c2312c',
};

/** 3D material palette (linear-space conversion happens in three.js). */
export const materials = {
  // CCTV camera (runtime treatment of the supplied GLB, see src/three/cameraModel.js)
  cameraHousing: '#163a6b', // deep metallic blue sun hood and wall plate
  cameraEdge: '#8fb4e6', // narrow cool edge light that separates the hood from the navy page
  cameraBody: '#aab3bf', // satin titanium body and arm
  cameraBezel: '#0a0f18', // dark optical bezel
  cameraStatus: '#e5c77d', // restrained champagne status light
  cameraStatusBody: '#3b2d12', // dark bronze cap around the status light
  // Orbs
  orbBase: '#0c1e3a',
  orbRim: '#5b86bf',
  // The 3D crest takes its colours from the logo palette (src/brand/palette.js),
  // see src/three/crestGeometry.js.
};

export const motion = {
  // Durations in seconds (GSAP units)
  fast: 0.35,
  base: 0.7,
  slow: 1.1,
  cinematic: 1.6,
  ease: {
    out: 'expo.out',
    inOut: 'power4.inOut',
    soft: 'power3.out',
  },
  // Binary decoding defaults
  binary: {
    tick: 55, // ms between digit flips
    stagger: 28, // ms between characters settling
    scramble: 420, // ms of pure scrambling before the first character settles
  },
};
