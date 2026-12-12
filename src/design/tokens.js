// JavaScript mirror of src/styles/tokens.css for three.js materials and GSAP.
// Keep the two files in sync.

export const colors = {
  charcoal: '#232421',
  ink800: '#1e1f1c',
  ink900: '#191a18',
  ink950: '#111210',
  graphite: '#2e2f2b',
  steel: '#8f908b', // dark surfaces; light surfaces use #5a5b56 (see index.css)
  fog: '#a5a5a0',
  paper: '#f5f5f2',
  signal: '#e50920',
  signalStrong: '#d1061c',
  signalDeep: '#b8061a',
  gold: '#cba44d',
  brandNavy: '#13306f',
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

export const breakpoints = {
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280,
  '2xl': 1536,
};
