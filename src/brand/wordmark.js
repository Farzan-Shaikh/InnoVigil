/*
 * InnoVigil wordmark ("InnoVigil") and subtitle ("TECHNOLOGIES PRIVATE LIMITED").
 *
 * Real Montserrat outlines (Bold for the wordmark, SemiBold for the subtitle,
 * SIL Open Font License 1.1), generated into ./generated/wordmark.js by
 * `npm run brand`, so no font is parsed or loaded at runtime.
 *
 * Units: 1 unit = 1 px of the client's original logo, like the crest.
 * WORDMARK_ORIGIN is the original-artwork position of the viewBox origin.
 * The subtitle shares the wordmark's coordinate system; WORDMARK_BLOCK_VIEWBOX
 * covers both lines.
 *
 * Parts (absolute M / L / C / Z, y down, closed; counters wind opposite):
 *   wordmarkParts.inno     "Inno"  (navy on light)
 *   wordmarkParts.vigil    "Vigil" (royal blue on light); the l's top is cut on a diagonal
 *   wordmarkParts.lAccent  gold parallelogram above the cut l
 *   subtitleParts.text     the subtitle glyphs as one path (glyphs: one path per glyph)
 *   subtitleParts.ruleLeft / ruleRight   thin gold rules either side of the subtitle
 */
import { SUBTITLE_GENERATED, WORDMARK_GENERATED } from './generated/wordmark.js';

export const WORDMARK_TEXT = WORDMARK_GENERATED.text;
export const SUBTITLE_TEXT = SUBTITLE_GENERATED.text;

export const WORDMARK_ORIGIN = WORDMARK_GENERATED.origin;
export const WORDMARK_VIEWBOX = WORDMARK_GENERATED.viewBox;
export const WORDMARK_BLOCK_VIEWBOX = SUBTITLE_GENERATED.blockViewBox;

/** capTop, baseline, xHeightTop, capHeight, left, right (wordmark units). */
export const WORDMARK_METRICS = WORDMARK_GENERATED.metrics;
/** capTop, baseline, capHeight, textLeft, textRight, ruleY, ruleThickness (wordmark units). */
export const SUBTITLE_METRICS = SUBTITLE_GENERATED.metrics;

export const WORDMARK_FONTS = { wordmark: WORDMARK_GENERATED.font, subtitle: SUBTITLE_GENERATED.font };

const join = (glyphs) => glyphs.map((g) => g.d).join(' ');

export const wordmarkParts = {
  inno: join(WORDMARK_GENERATED.glyphs.filter((g) => g.part === 'inno')),
  vigil: join(WORDMARK_GENERATED.glyphs.filter((g) => g.part === 'vigil')),
  lAccent: WORDMARK_GENERATED.lAccent,
};

export const subtitleParts = {
  text: join(SUBTITLE_GENERATED.glyphs),
  glyphs: SUBTITLE_GENERATED.glyphs.map((g) => g.d),
  ruleLeft: SUBTITLE_GENERATED.ruleLeft,
  ruleRight: SUBTITLE_GENERATED.ruleRight,
};

/** Per-glyph outlines with their characters, e.g. for tests. */
export const wordmarkGlyphs = WORDMARK_GENERATED.glyphs;
export const subtitleGlyphs = SUBTITLE_GENERATED.glyphs;
