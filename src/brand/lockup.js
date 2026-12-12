/*
 * Horizontal lockup layout shared by <Logo> and scripts/build-brand.mjs.
 * All numbers are in wordmark units (wordmark cap height = 100).
 */
import { EMBLEM_CONSTRUCTION, EMBLEM_VIEWBOX, WORDMARK_METRICS, WORDMARK_VIEWBOX } from './emblem.js';

export const LOCKUP_RULES = {
  emblemToCap: 1.9, // emblem height = wordmark cap height x 1.9
  gapToEmblemWidth: 0.45, // emblem-to-wordmark gap = emblem width x 0.45
  descriptorCap: 22, // descriptor cap height (IBM Plex Mono caps are 0.698 em)
  descriptorGap: 38, // wordmark baseline to descriptor cap top
  descriptorTracking: 0.42, // em
  monoCapRatio: 0.698,
};

const r = (n) => Math.round(n * 100) / 100;

export function lockupLayout({ descriptor = false } = {}) {
  const R = LOCKUP_RULES;
  const cap = WORDMARK_METRICS.capHeight;
  const s = (R.emblemToCap * cap) / EMBLEM_VIEWBOX.height;
  const ew = EMBLEM_VIEWBOX.width * s;
  const eh = EMBLEM_VIEWBOX.height * s;
  const gap = R.gapToEmblemWidth * ew;

  // Optical anchor: the wordmark (or wordmark + descriptor block) is centred on
  // the IV letters, which sit above the geometric centre because of the tip.
  const lensDy = EMBLEM_VIEWBOX.height - EMBLEM_CONSTRUCTION.height;
  const anchor = (lensDy + EMBLEM_CONSTRUCTION.capTop + EMBLEM_CONSTRUCTION.capHeight / 2) * s;
  // With the descriptor the two-line block is top-aligned to the shield's flat top instead.
  const blockH = descriptor ? cap + R.descriptorGap + R.descriptorCap : cap;
  const capTopY = descriptor ? lensDy * s : anchor - blockH / 2;
  const wordmarkY = capTopY - WORDMARK_METRICS.capTop;
  const wordmarkX = ew + gap;

  const width = wordmarkX + WORDMARK_VIEWBOX.width;
  const top = Math.min(0, wordmarkY);
  const bottom = Math.max(eh, wordmarkY + WORDMARK_VIEWBOX.height, capTopY + blockH);

  const out = {
    viewBox: { x: 0, y: r(top), width: r(width), height: r(bottom - top) },
    emblem: { x: 0, y: 0, scale: r(s * 1e4) / 1e4, width: r(ew), height: r(eh) },
    wordmark: { x: r(wordmarkX), y: r(wordmarkY), width: WORDMARK_VIEWBOX.width },
    descriptor: null,
  };
  if (descriptor) {
    const fontSize = R.descriptorCap / R.monoCapRatio;
    out.descriptor = {
      text: 'TECHNOLOGIES',
      x: r(wordmarkX - 0.06 * fontSize), // cancels the T's side bearing so it aligns with the I
      y: r(capTopY + cap + R.descriptorGap + R.descriptorCap), // baseline
      fontSize: r(fontSize),
      letterSpacing: r(fontSize * R.descriptorTracking),
    };
  }
  return out;
}
