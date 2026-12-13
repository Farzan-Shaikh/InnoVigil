// Pure helpers for the binary decode effect used by <BinaryReveal>.
// No DOM, no React: everything here is deterministic when a seed is supplied
// and is covered by src/lib/binary.test.js.

const WHITESPACE = /\s/;

/** Width of the jitter window, in characters of stagger, at jitter = 1. */
export const JITTER_SPAN = 10;

export const DECODE_ORDERS = ['ltr', 'center', 'random'];

/** True for any whitespace character (spaces are never scrambled). */
export function isSpace(ch) {
  return typeof ch === 'string' && ch.length > 0 && WHITESPACE.test(ch);
}

/**
 * mulberry32: tiny, fast 32-bit seeded PRNG. Returns a function producing
 * floats in [0, 1).
 */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** FNV-1a hash so that string seeds (e.g. an id) can drive mulberry32. */
export function hashSeed(value) {
  if (typeof value === 'number' && Number.isFinite(value)) return value >>> 0;
  const str = String(value);
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Returns a random source: seeded (deterministic) when seed is given, otherwise Math.random. */
export function createRng(seed) {
  return seed === undefined || seed === null ? Math.random : mulberry32(hashSeed(seed));
}

/** A random binary digit. */
export function randomBit(rng = Math.random) {
  return rng() < 0.5 ? '0' : '1';
}

/**
 * Class name for the k-th glyph: a string applies to every glyph, an array is
 * cycled per glyph (e.g. mixed gold and blue digits). Empty values give undefined.
 */
export function cycleClass(value, index) {
  if (Array.isArray(value)) {
    if (value.length === 0) return undefined;
    const i = Number.isInteger(index) ? ((index % value.length) + value.length) % value.length : 0;
    return value[i] || undefined;
  }
  return value || undefined;
}

/**
 * Splits a line into segments. `*word*` marks an accent; the asterisks are removed.
 * Unpaired asterisks are kept as literal text.
 *   parseMarkup('One *Two* three') → [{ text: 'One ', accent: false }, { text: 'Two', accent: true }, { text: ' three', accent: false }]
 */
export function parseMarkup(line) {
  if (line === undefined || line === null) return [];
  const source = String(line);
  const segments = [];
  const re = /\*([^*]+)\*/g;
  let last = 0;
  let match;
  while ((match = re.exec(source)) !== null) {
    if (match.index > last) segments.push({ text: source.slice(last, match.index), accent: false });
    segments.push({ text: match[1], accent: true });
    last = match.index + match[0].length;
  }
  if (last < source.length) segments.push({ text: source.slice(last), accent: false });
  return segments;
}

/** Removes accent markup, returning the plain text of a line. */
export function stripMarkup(line) {
  return parseMarkup(line)
    .map((s) => s.text)
    .join('');
}

let segmenter;
/** Splits text into user-perceived characters (grapheme clusters where supported). */
export function splitGraphemes(text) {
  const str = String(text ?? '');
  if (typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function') {
    segmenter ??= new Intl.Segmenter(undefined, { granularity: 'grapheme' });
    return Array.from(segmenter.segment(str), (s) => s.segment);
  }
  return Array.from(str);
}

/**
 * Builds the render model for BinaryReveal.
 * - Each line is split into words (runs of non-whitespace); whitespace collapses to one space.
 * - `chars` is the flat character list used for planning: words joined by ' ' within a line,
 *   lines joined by ' '. Every rendered glyph carries its index `i` into `chars`.
 * - `text` is the accessible plain text (lines joined by spaces).
 */
export function buildGlyphModel(lines) {
  const list = Array.isArray(lines) ? lines : lines === undefined || lines === null ? [] : [lines];
  const chars = [];
  const outLines = [];

  for (const line of list) {
    const words = [];
    let word = null;
    for (const seg of parseMarkup(line)) {
      for (const ch of splitGraphemes(seg.text)) {
        if (isSpace(ch)) {
          word = null;
          continue;
        }
        if (!word) {
          // One separator space before every word except the very first one
          // (covers both word gaps and line breaks).
          if (words.length > 0 || outLines.length > 0) chars.push(' ');
          word = { chars: [] };
          words.push(word);
        }
        word.chars.push({ ch, accent: seg.accent, i: chars.length });
        chars.push(ch);
      }
    }
    if (words.length > 0) outLines.push({ words });
  }

  return { lines: outLines, chars, text: chars.join('') };
}

/**
 * Computes when each character settles into its real glyph, in ms from the start.
 * Spaces get 0 and are never scrambled. Every other character settles at
 * `scramble + rank * stagger + offset`, where rank depends on `order` and
 * offset ∈ [0, jitter × JITTER_SPAN × stagger) adds slight randomness.
 *
 * @param {string|string[]} chars
 * @param {{ stagger?: number, scramble?: number, jitter?: number, order?: 'ltr'|'center'|'random', seed?: number|string }} [options]
 * @returns {number[]}
 */
export function createDecodePlan(chars, { stagger = 28, scramble = 420, jitter = 0.35, order = 'ltr', seed } = {}) {
  const list = typeof chars === 'string' ? splitGraphemes(chars) : Array.from(chars ?? []);
  const rng = createRng(seed);
  const st = Math.max(0, Number(stagger) || 0);
  const sc = Math.max(0, Number(scramble) || 0);
  const jt = Math.min(1, Math.max(0, Number(jitter) || 0));
  const mode = DECODE_ORDERS.includes(order) ? order : 'ltr';

  const slots = [];
  for (let i = 0; i < list.length; i += 1) if (!isSpace(list[i])) slots.push(i);
  const n = slots.length;

  let ranks;
  if (mode === 'center') {
    const mid = (n - 1) / 2;
    ranks = slots.map((_, k) => Math.abs(k - mid));
  } else if (mode === 'random') {
    ranks = slots.map((_, k) => k);
    for (let k = n - 1; k > 0; k -= 1) {
      const j = Math.floor(rng() * (k + 1));
      [ranks[k], ranks[j]] = [ranks[j], ranks[k]];
    }
  } else {
    ranks = slots.map((_, k) => k);
  }

  const spread = jt * JITTER_SPAN * st;
  const plan = new Array(list.length).fill(0);
  for (let k = 0; k < n; k += 1) {
    const offset = spread > 0 ? rng() * spread : 0;
    plan[slots[k]] = Math.round(sc + ranks[k] * st + offset);
  }
  return plan;
}

/** Total duration of a plan (the latest settle time), in ms. */
export function planDuration(plan) {
  let max = 0;
  for (const t of plan ?? []) if (t > max) max = t;
  return max;
}
