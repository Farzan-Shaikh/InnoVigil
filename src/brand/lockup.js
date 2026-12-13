/*
 * Lockup layouts shared by <Logo> and scripts/build-brand.mjs.
 *
 * Units are the original logo's pixels, like the crest and the wordmark, so the
 * primary lockup reproduces the original layout exactly: crest on the left, a
 * thin gold divider, "InnoVigil" on the right with the subtitle and its rules
 * centred underneath.
 *
 *   primary  crest | divider | wordmark + subtitle      (subtitle: true)
 *   compact  crest | divider | wordmark, no subtitle    (subtitle: false; navigation)
 *
 * In both, the wordmark's cap height is centred on the crest's centre line, as
 * in the original (crest centre y 312.5, cap centre y 315.5 on the artwork).
 */
import { CREST_ORIGIN, CREST_VIEWBOX } from './crest.js';
import { SUBTITLE_METRICS, WORDMARK_BLOCK_VIEWBOX, WORDMARK_METRICS, WORDMARK_ORIGIN, WORDMARK_VIEWBOX } from './wordmark.js';

export const LOCKUP_CONSTRUCTION = {
  divider: { x: 465.5, width: 3, top: 227.5, bottom: 447.5 }, // as measured on the original
  // Compact lockup: wordmark enlarged for legibility at 36-44 px, divider spans the word.
  compact: { wordScale: 1.18, gap: 28, dividerOvershoot: 0.42 },
};

const r = (v) => Math.round(v * 100) / 100;

/**
 * Layout for a lockup. All coordinates in lockup viewBox units (the viewBox starts at 0 0).
 * Returns { viewBox, crest: {x, y}, divider: {x, y, width, height}, wordmark: {x, y, scale}, subtitle }.
 */
export function lockupLayout({ subtitle = true } = {}) {
  const L = LOCKUP_CONSTRUCTION;
  const crest = { x: CREST_ORIGIN.x, y: CREST_ORIGIN.y, width: CREST_VIEWBOX.width, height: CREST_VIEWBOX.height };
  let word;
  let divider;
  if (subtitle) {
    word = { x: WORDMARK_ORIGIN.x, y: WORDMARK_ORIGIN.y, scale: 1, width: WORDMARK_BLOCK_VIEWBOX.width, height: WORDMARK_BLOCK_VIEWBOX.height };
    divider = { x: L.divider.x, y: L.divider.top, width: L.divider.width, height: L.divider.bottom - L.divider.top };
  } else {
    const k = L.compact.wordScale;
    const capMid = WORDMARK_ORIGIN.y + WORDMARK_METRICS.capTop + WORDMARK_METRICS.capHeight / 2; // on the artwork
    const x = L.divider.x + L.divider.width + L.compact.gap - WORDMARK_METRICS.left * k;
    const y = capMid - (WORDMARK_METRICS.capTop + WORDMARK_METRICS.capHeight / 2) * k;
    word = { x, y, scale: k, width: WORDMARK_VIEWBOX.width * k, height: WORDMARK_VIEWBOX.height * k };
    const half = (WORDMARK_METRICS.capHeight * k) / 2 + WORDMARK_METRICS.capHeight * k * L.compact.dividerOvershoot;
    divider = { x: L.divider.x, y: capMid - half, width: L.divider.width, height: 2 * half };
  }
  const x0 = Math.min(crest.x, divider.x, word.x);
  const y0 = Math.min(crest.y, divider.y, word.y);
  const x1 = Math.max(crest.x + crest.width, divider.x + divider.width, word.x + word.width);
  const y1 = Math.max(crest.y + crest.height, divider.y + divider.height, word.y + word.height);
  const shift = (o) => ({ ...o, x: r(o.x - x0), y: r(o.y - y0) });
  return {
    viewBox: { x: 0, y: 0, width: r(x1 - x0), height: r(y1 - y0) },
    crest: shift(crest),
    divider: shift(divider),
    wordmark: shift(word),
    subtitle,
    /** Position of the lockup's 0 0 on the original artwork (for overlays). */
    origin: { x: x0, y: y0 },
  };
}

/** Subtitle cap height as a fraction of the lockup height, for minimum-size rules. */
export const SUBTITLE_CAP_RATIO = SUBTITLE_METRICS.capHeight / CREST_VIEWBOX.height;
