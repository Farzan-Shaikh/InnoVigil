/*
 * Wordmark and subtitle outlines from Montserrat (SIL Open Font License 1.1),
 * generated once into src/brand/generated/wordmark.js by scripts/build-brand.mjs
 * so the site never parses fonts at runtime.
 *
 * Units: 1 unit = 1 px of the client's original 1280 x 640 logo, the same as the
 * crest (src/brand/crest.js). Size, baseline and spacing were fitted to the
 * original by overlay (.research/brand2/wordfit.mjs, spacing.mjs, subfit2.mjs).
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { contoursToPath, layoutLine, parseTTF } from './ttf.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

export const WORDMARK_SPEC = {
  font: 'assets/fonts/montserrat/Montserrat-Bold.ttf',
  text: 'InnoVigil',
  split: 4, // "Inno" (navy) | "Vigil" (royal blue)
  capHeight: 124, // cap height in original-artwork px (Montserrat caps are 700 units)
  baseline: 377.5,
  left: 499.6, // left edge of the I (puts its centre on the original's I centre, x 514)
  kerning: true, // Montserrat's own GPOS pair kerning
  tracking: -49, // font units, tighter than text setting, as in the original
  // Pair adjustments (font units) that put every glyph centre on the original's glyph centre.
  pairs: { In: -20, nn: -45, no: -10, oV: -10, Vi: 40, ig: 10, il: 30 },
  // The final l: stem cut on a rising diagonal, gold accent above it (font units, glyph space).
  lCut: { y: 576, slope: 0.52, gap: 30, accentTop: 742 },
};

export const SUBTITLE_SPEC = {
  font: 'assets/fonts/montserrat/Montserrat-SemiBold.ttf',
  text: 'TECHNOLOGIES PRIVATE LIMITED',
  capHeight: 21,
  baseline: 446,
  width: 600, // ink width of the line, as in the original
  ruleGap: 11, // space between a rule and the text
  ruleThickness: 4,
};

const round = (v) => Math.round(v * 100) / 100;

function loadFont(file) {
  return parseTTF(readFileSync(join(root, file)));
}

/** "InnoVigil": positioned glyph outlines, the l cut and its accent. */
export function buildWordmark(spec = WORDMARK_SPEC) {
  const font = loadFont(spec.font);
  const s = spec.capHeight / font.capHeight;
  const { glyphs } = layoutLine(font, spec.text, { kerning: spec.kerning, tracking: spec.tracking, pairAdjust: spec.pairs });
  const first = font.glyph(glyphs[0].gid);
  const ox = spec.left - first.xMin * s;
  const map = (gx) => (x, y) => ({ x: ox + (gx + x) * s, y: spec.baseline - y * s });

  const out = glyphs.map((g, i) => {
    const glyph = font.glyph(g.gid);
    let contours = glyph.contours;
    let accent = null;
    if (i === glyphs.length - 1 && g.ch === 'l') {
      // Montserrat's l is a single rectangle; replace its top with the diagonal cut.
      const c = contours[0];
      const xs = c.map((p) => p.x);
      const ys = c.map((p) => p.y);
      if (contours.length !== 1 || c.length !== 4 || c.some((p) => !p.on)) throw new Error('Unexpected l outline');
      const x0 = Math.min(...xs);
      const x1 = Math.max(...xs);
      const y0 = Math.min(...ys);
      const cut = (x) => spec.lCut.y + spec.lCut.slope * (x - x0);
      // y-up font space, clockwise like TrueType outer contours.
      contours = [
        [
          { x: x0, y: y0, on: true },
          { x: x0, y: cut(x0), on: true },
          { x: x1, y: cut(x1), on: true },
          { x: x1, y: y0, on: true },
        ],
      ];
      const b = (x) => cut(x) + spec.lCut.gap;
      const t = (x) => spec.lCut.accentTop + spec.lCut.slope * (x - x0);
      accent = [
        [
          { x: x0, y: b(x0), on: true },
          { x: x0, y: t(x0), on: true },
          { x: x1, y: t(x1), on: true },
          { x: x1, y: b(x1), on: true },
        ],
      ];
    }
    return {
      char: g.ch,
      d: contoursToPath(contours, map(g.x)),
      accent: accent ? contoursToPath(accent, map(g.x)) : null,
      left: round(ox + (g.x + glyph.xMin) * s),
      right: round(ox + (g.x + glyph.xMax) * s),
    };
  });

  // Bounds from the outlines (accent and descender included).
  const allY = [];
  const allX = [];
  for (const g of out)
    for (const d of [g.d, g.accent].filter(Boolean))
      for (const m of d.matchAll(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g)) {
        allX.push(Number(m[1]));
        allY.push(Number(m[2]));
      }
  const xHeightTop = spec.baseline - font.xHeight * s;
  return {
    font,
    scale: s,
    glyphs: out,
    bounds: { x0: Math.min(...allX), x1: Math.max(...allX), y0: Math.min(...allY), y1: Math.max(...allY) },
    metrics: {
      capTop: round(spec.baseline - spec.capHeight),
      baseline: spec.baseline,
      xHeightTop: round(xHeightTop),
      capHeight: spec.capHeight,
    },
  };
}

/** "TECHNOLOGIES PRIVATE LIMITED": glyph outlines centred under the wordmark, plus the two rules. */
export function buildSubtitle(wordmark, spec = SUBTITLE_SPEC) {
  const font = loadFont(spec.font);
  const s = spec.capHeight / font.capHeight;
  const text = spec.text;
  const probe = layoutLine(font, text, { kerning: true });
  const firstG = font.glyph(probe.glyphs[0].gid);
  const lastP = probe.glyphs[probe.glyphs.length - 1];
  const lastG = font.glyph(lastP.gid);
  const ink0 = (lastP.x + lastG.xMax - firstG.xMin) * s;
  const tracking = (spec.width - ink0) / s / (text.length - 1);
  const { glyphs } = layoutLine(font, text, { kerning: true, tracking });
  const left = wordmark.bounds.x0;
  const right = wordmark.bounds.x1;
  const textLeft = (left + right) / 2 - spec.width / 2;
  const ox = textLeft - firstG.xMin * s;
  const paths = glyphs
    .filter((g) => g.ch !== ' ')
    .map((g) => ({ char: g.ch, d: contoursToPath(font.glyph(g.gid).contours, (x, y) => ({ x: ox + (g.x + x) * s, y: spec.baseline - y * s })) }));
  const mid = spec.baseline - spec.capHeight / 2;
  const t = spec.ruleThickness / 2;
  const rect = (x0, x1) => `M ${round(x0)} ${round(mid - t)} L ${round(x1)} ${round(mid - t)} L ${round(x1)} ${round(mid + t)} L ${round(x0)} ${round(mid + t)} Z`;
  return {
    font,
    tracking: round(tracking),
    glyphs: paths,
    ruleLeft: rect(left, textLeft - spec.ruleGap),
    ruleRight: rect(textLeft + spec.width + spec.ruleGap, right),
    metrics: {
      capTop: round(spec.baseline - spec.capHeight),
      baseline: spec.baseline,
      capHeight: spec.capHeight,
      textLeft: round(textLeft),
      textRight: round(textLeft + spec.width),
      ruleY: round(mid),
      ruleThickness: spec.ruleThickness,
    },
  };
}

/** Source of src/brand/generated/wordmark.js. */
export function wordmarkModuleSource() {
  const w = buildWordmark();
  const sub = buildSubtitle(w);
  // Shared origin for word and subtitle: the top-left of the word's bounds, rounded out.
  const origin = { x: Math.floor(w.bounds.x0) - 1, y: Math.floor(w.bounds.y0) - 1 };
  const shift = (d) => d.replace(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g, (_, x, y) => `${round(Number(x) - origin.x)} ${round(Number(y) - origin.y)}`);
  const shiftMetrics = (m) =>
    Object.fromEntries(
      Object.entries(m).map(([k, v]) => [k, /top|baseline|ruleY/i.test(k) ? round(v - origin.y) : /left|right/i.test(k) ? round(v - origin.x) : v]),
    );
  const wordWidth = Math.ceil(w.bounds.x1) + 1 - origin.x;
  const wordHeight = Math.ceil(w.bounds.y1) + 1 - origin.y;
  const blockHeight = Math.ceil(sub.metrics.baseline) + 1 - origin.y;
  const data = {
    text: WORDMARK_SPEC.text,
    font: { family: w.font.family, style: w.font.subfamily, version: w.font.version, licence: 'SIL Open Font License 1.1' },
    origin,
    viewBox: { x: 0, y: 0, width: wordWidth, height: wordHeight },
    metrics: { ...shiftMetrics(w.metrics), left: round(w.bounds.x0 - origin.x), right: round(w.bounds.x1 - origin.x) },
    // One entry per glyph; src/brand/wordmark.js joins them into the "Inno" and "Vigil" parts.
    glyphs: w.glyphs.map((g, i) => ({ char: g.char, part: i < WORDMARK_SPEC.split ? 'inno' : 'vigil', d: shift(g.d) })),
    lAccent: shift(w.glyphs[w.glyphs.length - 1].accent),
  };
  const subtitle = {
    text: SUBTITLE_SPEC.text,
    font: { family: sub.font.family, style: sub.font.subfamily, version: sub.font.version, licence: 'SIL Open Font License 1.1' },
    tracking: sub.tracking,
    blockViewBox: { x: 0, y: 0, width: wordWidth, height: blockHeight },
    metrics: shiftMetrics(sub.metrics),
    glyphs: sub.glyphs.map((g) => ({ char: g.char, d: shift(g.d) })),
    ruleLeft: shift(sub.ruleLeft),
    ruleRight: shift(sub.ruleRight),
  };
  return (
    `// Generated by scripts/build-brand.mjs (scripts/lib/wordmark.mjs) from Montserrat Bold and SemiBold\n` +
    `// (SIL Open Font License 1.1, assets/fonts/montserrat/OFL.txt). Do not edit by hand: run npm run brand.\n` +
    `// Units: 1 unit = 1 px of the original logo; origin is the original-artwork position of 0 0.\n\n` +
    `export const WORDMARK_GENERATED = ${JSON.stringify(data, null, 2)};\n\n` +
    `export const SUBTITLE_GENERATED = ${JSON.stringify(subtitle, null, 2)};\n`
  );
}
