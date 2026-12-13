/*
 * Logo colours. Sampled from the client's original logo (references/logo.jpeg,
 * median over small boxes, see docs/BRAND.md) and harmonised with the site
 * tokens in src/styles/tokens.css (navy-950 page, gold-500, paper, ink).
 *
 * Gradients are used only where the original carries metal (gold border, V,
 * ring and l accent; silver I and camera) and on the two shield facets. Each
 * has two or three stops. Every role also has a flat colour for small sizes,
 * one-colour use and print.
 */

/** Named colours. */
export const BRAND_COLORS = {
  // Site tokens (tokens.css)
  navy975: '#040E1F',
  navy950: '#06152E', // page background, favicon and app-icon tile
  paper: '#F7F8FC', // off-white, mono-light
  ink: '#101B2E', // text on light, mono-dark
  gold: '#D4A437', // gold-500: flat gold for rules, divider and small sizes
  slate300: '#A7B4C7', // subtitle on dark

  // Logo colours (sampled, then rounded to a clean value)
  inno: '#03113E', // "Inno" and the subtitle on light (sampled #010F3C to #021041)
  vigil: '#0B57B8', // "Vigil" on light (flat equivalent of the #0164C5 to #011D66 gradient)
  innoOnDark: '#F7F8FC', // "Inno" on navy
  vigilOnDark: '#5AA2EA', // "Vigil" on navy (between the brief's #4F9BE8 and #6BB3EE)
  goldLight: '#F6D985', // champagne highlight (sampled #FEE99C to #F1C257)
  goldMid: '#DCA43A', // sampled #DEA62D to #E0A934
  goldDeep: '#AD7213', // sampled #B06D03 to #C78B13
  silverLight: '#FBFBFA', // I and camera highlights (sampled #F1F1F1 to #F8F9F5)
  silverMid: '#DCDEE1',
  silverDeep: '#B3B8BF', // sampled #C0C0C0, #BAB8B9, #A9AAAF
  lens: '#0B121B', // camera glass (sampled #0C1319)
  iris: '#34495F', // lighter glass ring inside the lens (sampled #50555B, #3A4A5A)
  facetLeftLight: '#0B378A', // left facet, upper left (sampled #033588)
  facetLeftDeep: '#03134A', // left facet, bottom (sampled #021139 to #041343)
  facetRightDeep: '#06215F', // right facet, top (sampled #02113C to #082F7C)
  facetRightLight: '#0A64D6', // right facet, lower right (sampled #0264D7 to #0073F2)
  ringNavy: '#0A1A52', // navy edge of the ring (sampled #0B194D, #03153F)
  ringBlue: '#0B47AE', // blue back face of the ring (sampled #053282 to #0348B5)
};

const C = BRAND_COLORS;

/**
 * Paint per crest colour role. A paint is a flat colour string or a gradient:
 * { type: 'linear', units: 'bbox' | 'user', x1, y1, x2, y2, stops: [[offset, colour], ...] }.
 * 'user' coordinates are crest viewBox units (see src/brand/crest.js).
 */
export const CREST_PAINT = {
  full: {
    // Border and V: champagne along the top edges, deep gold toward the tip.
    gold: { type: 'linear', units: 'bbox', x1: 0.25, y1: 0, x2: 0.7, y2: 1, stops: [[0, C.goldLight], [0.48, C.goldMid], [1, C.goldDeep]] },
    // Ring: deep at the lower-left belly, light toward the upper-right tip.
    ringGold: { type: 'linear', units: 'bbox', x1: 0.1, y1: 1, x2: 0.8, y2: 0, stops: [[0, C.goldDeep], [0.45, C.goldMid], [1, C.goldLight]] },
    silver: { type: 'linear', units: 'bbox', x1: 0, y1: 0, x2: 0.35, y2: 1, stops: [[0, C.silverLight], [0.55, C.silverMid], [1, C.silverDeep]] },
    // Hood: white top face, quick turn to the light grey side face.
    cameraHood: { type: 'linear', units: 'bbox', x1: 0, y1: 0, x2: 0, y2: 1, stops: [[0, '#FFFFFF'], [0.4, '#F1F2F4'], [1, '#C8CDD4']] },
    cameraBody: { type: 'linear', units: 'bbox', x1: 0, y1: 0, x2: 0, y2: 1, stops: [[0, '#F4F5F7'], [0.6, C.silverMid], [1, C.silverDeep]] },
    cameraShade: { type: 'linear', units: 'bbox', x1: 0, y1: 0, x2: 0, y2: 1, stops: [[0, C.silverMid], [1, C.silverDeep]] },
    lens: C.lens,
    iris: C.iris,
    glint: '#FFFFFF',
    // Left facet: lighter at the upper left, deep navy toward the centre line and the tip.
    facetLeft: { type: 'linear', units: 'user', x1: 70, y1: 90, x2: 215, y2: 330, stops: [[0, C.facetLeftLight], [0.55, '#05195A'], [1, C.facetLeftDeep]] },
    // Right facet: deep navy behind the camera, royal blue toward the lower right.
    facetRight: { type: 'linear', units: 'user', x1: 250, y1: 70, x2: 330, y2: 340, stops: [[0, C.facetRightDeep], [0.45, '#0A2F7E'], [1, C.facetRightLight]] },
    ringNavy: C.ringNavy,
    ringBlue: C.ringBlue,
  },
  // Flat colours: favicon, small sizes, embroidery-style uses.
  flat: {
    gold: C.gold,
    ringGold: C.gold,
    silver: '#E6E8EB',
    cameraHood: '#F2F3F5',
    cameraBody: '#C9CDD3',
    cameraShade: '#BCC1C8',
    lens: C.lens,
    iris: C.iris,
    glint: '#FFFFFF',
    facetLeft: '#06246A',
    facetRight: '#0A4FB4',
    ringNavy: C.ringNavy,
    ringBlue: C.ringBlue,
  },
};

/** Wordmark colours per lockup variant. */
export const WORDMARK_COLORS = {
  'on-light': { inno: C.inno, vigil: C.vigil, accent: C.gold, subtitle: C.inno, rule: C.gold, divider: C.gold },
  'on-dark': { inno: C.innoOnDark, vigil: C.vigilOnDark, accent: C.gold, subtitle: C.slate300, rule: C.gold, divider: C.gold },
  'mono-light': { inno: C.paper, vigil: C.paper, accent: C.paper, subtitle: C.paper, rule: C.paper, divider: C.paper },
  'mono-dark': { inno: C.ink, vigil: C.ink, accent: C.ink, subtitle: C.ink, rule: C.ink, divider: C.ink },
};
