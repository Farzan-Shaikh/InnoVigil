import { describe, expect, it, vi } from 'vitest';
import {
  JITTER_SPAN,
  buildGlyphModel,
  createDecodePlan,
  createRng,
  cycleClass,
  hashSeed,
  isSpace,
  mulberry32,
  parseMarkup,
  planDuration,
  randomBit,
  splitGraphemes,
  stripMarkup,
} from './binary.js';

describe('parseMarkup', () => {
  it('returns a single plain segment for text without markup', () => {
    expect(parseMarkup('Intelligent security')).toEqual([{ text: 'Intelligent security', accent: false }]);
  });

  it('marks *word* as accent and removes the asterisks', () => {
    expect(parseMarkup('Smarter *protection* today')).toEqual([
      { text: 'Smarter ', accent: false },
      { text: 'protection', accent: true },
      { text: ' today', accent: false },
    ]);
  });

  it('handles accents at the start and end of the line', () => {
    expect(parseMarkup('*Single* point *solution*')).toEqual([
      { text: 'Single', accent: true },
      { text: ' point ', accent: false },
      { text: 'solution', accent: true },
    ]);
  });

  it('supports multi-word accents and adjacent accents', () => {
    expect(parseMarkup('*two words*')).toEqual([{ text: 'two words', accent: true }]);
    expect(parseMarkup('*A**B*')).toEqual([
      { text: 'A', accent: true },
      { text: 'B', accent: true },
    ]);
  });

  it('keeps unpaired or empty asterisks as literal text', () => {
    expect(parseMarkup('5 * 3')).toEqual([{ text: '5 * 3', accent: false }]);
    expect(parseMarkup('a ** b')).toEqual([{ text: 'a ** b', accent: false }]);
    expect(parseMarkup('*open only')).toEqual([{ text: '*open only', accent: false }]);
  });

  it('returns an empty array for empty or missing input', () => {
    expect(parseMarkup('')).toEqual([]);
    expect(parseMarkup(undefined)).toEqual([]);
    expect(parseMarkup(null)).toEqual([]);
  });

  it('coerces non-string input', () => {
    expect(parseMarkup(2026)).toEqual([{ text: '2026', accent: false }]);
  });

  it('stripMarkup returns the plain text', () => {
    expect(stripMarkup('A *secure* cyberspace')).toBe('A secure cyberspace');
  });
});

describe('isSpace / splitGraphemes', () => {
  it('detects whitespace characters only', () => {
    expect(isSpace(' ')).toBe(true);
    expect(isSpace('\n')).toBe(true);
    expect(isSpace('\u00a0')).toBe(true);
    expect(isSpace('A')).toBe(false);
    expect(isSpace('')).toBe(false);
    expect(isSpace(undefined)).toBe(false);
  });

  it('splits by user-perceived characters', () => {
    expect(splitGraphemes('AB C')).toEqual(['A', 'B', ' ', 'C']);
    expect(splitGraphemes('é')).toHaveLength(1);
    expect(splitGraphemes('')).toEqual([]);
  });
});

describe('seeded randomness', () => {
  it('mulberry32 is deterministic and stays within [0, 1)', () => {
    const a = mulberry32(42);
    const b = mulberry32(42);
    const seqA = Array.from({ length: 200 }, () => a());
    const seqB = Array.from({ length: 200 }, () => b());
    expect(seqA).toEqual(seqB);
    for (const v of seqA) {
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });

  it('different seeds give different sequences', () => {
    const a = mulberry32(1);
    const b = mulberry32(2);
    expect(Array.from({ length: 5 }, () => a())).not.toEqual(Array.from({ length: 5 }, () => b()));
  });

  it('hashSeed accepts numbers and strings', () => {
    expect(hashSeed(7)).toBe(7);
    expect(hashSeed('hero')).toBe(hashSeed('hero'));
    expect(hashSeed('hero')).not.toBe(hashSeed('heros'));
  });

  it('createRng falls back to Math.random without a seed', () => {
    expect(createRng()).toBe(Math.random);
    expect(createRng(null)).toBe(Math.random);
    expect(createRng(3)).not.toBe(Math.random);
  });
});

describe('randomBit', () => {
  it('maps the random source to 0 / 1', () => {
    expect(randomBit(() => 0)).toBe('0');
    expect(randomBit(() => 0.49)).toBe('0');
    expect(randomBit(() => 0.5)).toBe('1');
    expect(randomBit(() => 0.99)).toBe('1');
  });

  it('only ever returns "0" or "1" and produces both', () => {
    const rng = mulberry32(9);
    const seen = new Set(Array.from({ length: 100 }, () => randomBit(rng)));
    expect([...seen].sort()).toEqual(['0', '1']);
  });

  it('uses Math.random by default', () => {
    const spy = vi.spyOn(Math, 'random').mockReturnValue(0.9);
    expect(randomBit()).toBe('1');
    expect(spy).toHaveBeenCalledTimes(1);
    spy.mockRestore();
  });
});

describe('cycleClass', () => {
  it('applies a string to every glyph', () => {
    expect(cycleClass('text-gold-500', 0)).toBe('text-gold-500');
    expect(cycleClass('text-gold-500', 17)).toBe('text-gold-500');
  });

  it('cycles an array per glyph (mixed gold and blue digits)', () => {
    const classes = ['text-gold-500', 'text-blue-300', 'text-gold-300'];
    expect([0, 1, 2, 3, 4, 5].map((i) => cycleClass(classes, i))).toEqual([
      'text-gold-500',
      'text-blue-300',
      'text-gold-300',
      'text-gold-500',
      'text-blue-300',
      'text-gold-300',
    ]);
  });

  it('handles empty, missing and odd input', () => {
    expect(cycleClass([], 3)).toBeUndefined();
    expect(cycleClass('', 0)).toBeUndefined();
    expect(cycleClass(undefined, 0)).toBeUndefined();
    expect(cycleClass(['a', 'b'], -1)).toBe('b');
    expect(cycleClass(['a', 'b'], undefined)).toBe('a');
  });
});

describe('createDecodePlan', () => {
  it('returns one settle time per character and accepts strings or arrays', () => {
    expect(createDecodePlan('HELLO', { seed: 1 })).toHaveLength(5);
    expect(createDecodePlan(['H', 'I'], { seed: 1 })).toHaveLength(2);
    expect(createDecodePlan('')).toEqual([]);
    expect(createDecodePlan(undefined)).toEqual([]);
  });

  it('gives spaces 0 and never schedules them', () => {
    const chars = 'A SECURE  CYBERSPACE';
    const plan = createDecodePlan(chars, { seed: 3 });
    [...chars].forEach((ch, i) => {
      if (ch === ' ') expect(plan[i]).toBe(0);
      else expect(plan[i]).toBeGreaterThan(0);
    });
    expect(createDecodePlan('   ', { seed: 1 })).toEqual([0, 0, 0]);
  });

  it('ltr without jitter settles exactly scramble + k * stagger (spaces skipped)', () => {
    const plan = createDecodePlan('AB CD', { stagger: 30, scramble: 400, jitter: 0, seed: 1 });
    expect(plan).toEqual([400, 430, 0, 460, 490]);
  });

  it('no character settles before the scramble phase ends', () => {
    const plan = createDecodePlan('INTELLIGENT SECURITY SMARTER PROTECTION', { seed: 11 });
    plan.forEach((t, i) => {
      if (t !== 0) expect(t).toBeGreaterThanOrEqual(420);
      else expect('INTELLIGENT SECURITY SMARTER PROTECTION'[i]).toBe(' ');
    });
  });

  it('keeps jitter within [0, jitter × JITTER_SPAN × stagger]', () => {
    const text = 'X'.repeat(300);
    const stagger = 28;
    const scramble = 420;
    const jitter = 0.35;
    const plan = createDecodePlan(text, { stagger, scramble, jitter, seed: 5 });
    const maxOffset = jitter * JITTER_SPAN * stagger;
    plan.forEach((t, k) => {
      const base = scramble + k * stagger;
      expect(t).toBeGreaterThanOrEqual(base);
      expect(t).toBeLessThanOrEqual(Math.round(base + maxOffset));
    });
    // Jitter really introduces local reordering ("slight randomness").
    const inversions = plan.slice(1).filter((t, k) => t < plan[k]).length;
    expect(inversions).toBeGreaterThan(0);
  });

  it('ltr is roughly left to right even with jitter', () => {
    const plan = createDecodePlan('ABCDEFGHIJKLMNOPQRSTUVWXYZ'.repeat(4), { seed: 8 });
    const firstQuarter = plan.slice(0, 26);
    const lastQuarter = plan.slice(-26);
    expect(Math.max(...firstQuarter)).toBeLessThan(Math.min(...lastQuarter));
  });

  it('is deterministic for a given seed and varies between seeds', () => {
    const a = createDecodePlan('ENABLING A SECURE CYBERSPACE', { seed: 'hero' });
    const b = createDecodePlan('ENABLING A SECURE CYBERSPACE', { seed: 'hero' });
    const c = createDecodePlan('ENABLING A SECURE CYBERSPACE', { seed: 'other' });
    expect(a).toEqual(b);
    expect(a).not.toEqual(c);
  });

  it('center order settles the middle first, symmetrically', () => {
    const plan = createDecodePlan('ABCDEFG', { order: 'center', jitter: 0, stagger: 10, scramble: 100 });
    expect(plan).toEqual([130, 120, 110, 100, 110, 120, 130]);
    const even = createDecodePlan('ABCD', { order: 'center', jitter: 0, stagger: 10, scramble: 100 });
    expect(even).toEqual([115, 105, 105, 115]);
  });

  it('random order is a permutation of the ltr schedule', () => {
    const text = 'SURVEILLANCE AND INTEGRATION';
    const opts = { stagger: 20, scramble: 300, jitter: 0, seed: 21 };
    const ltr = createDecodePlan(text, { ...opts, order: 'ltr' });
    const random = createDecodePlan(text, { ...opts, order: 'random' });
    const nonSpace = (p) => p.filter((_, i) => text[i] !== ' ').sort((x, y) => x - y);
    expect(nonSpace(random)).toEqual(nonSpace(ltr));
    expect(random).not.toEqual(ltr);
    [...text].forEach((ch, i) => ch === ' ' && expect(random[i]).toBe(0));
  });

  it('falls back to ltr for an unknown order and clamps bad numbers', () => {
    const opts = { jitter: 0, stagger: 10, scramble: 50 };
    expect(createDecodePlan('ABC', { ...opts, order: 'zigzag' })).toEqual(createDecodePlan('ABC', { ...opts, order: 'ltr' }));
    expect(createDecodePlan('AB', { stagger: -5, scramble: -1, jitter: 0 })).toEqual([0, 0]);
    expect(createDecodePlan('AB', { stagger: 10, scramble: 20, jitter: 5, seed: 1 }).every((t) => t <= 20 + 10 + JITTER_SPAN * 10)).toBe(true);
  });

  it('returns integer milliseconds', () => {
    const plan = createDecodePlan('PRECISION', { seed: 4, stagger: 27.3 });
    plan.forEach((t) => expect(Number.isInteger(t)).toBe(true));
  });

  it('handles 200+ characters quickly', () => {
    const text = 'CCTV ACCESS CONTROL INTRUSION DETECTION '.repeat(10);
    const start = performance.now();
    const plan = createDecodePlan(text, { seed: 2 });
    expect(plan).toHaveLength(text.length);
    expect(performance.now() - start).toBeLessThan(50);
  });
});

describe('planDuration', () => {
  it('returns the latest settle time', () => {
    expect(planDuration([0, 420, 448, 0, 476])).toBe(476);
  });

  it('returns 0 for empty or missing plans', () => {
    expect(planDuration([])).toBe(0);
    expect(planDuration(undefined)).toBe(0);
  });

  it('matches scramble + (n - 1) × stagger for ltr without jitter', () => {
    const plan = createDecodePlan('ABCDE', { jitter: 0, stagger: 28, scramble: 420 });
    expect(planDuration(plan)).toBe(420 + 4 * 28);
  });
});

describe('buildGlyphModel', () => {
  it('splits lines into words and indexes every glyph into the flat char list', () => {
    const model = buildGlyphModel(['Intelligent security.', '*Smarter* protection.']);
    expect(model.text).toBe('Intelligent security. Smarter protection.');
    expect(model.chars.join('')).toBe(model.text);
    expect(model.lines).toHaveLength(2);
    expect(model.lines[0].words.map((w) => w.chars.map((c) => c.ch).join(''))).toEqual(['Intelligent', 'security.']);
    expect(model.lines[1].words.map((w) => w.chars.map((c) => c.ch).join(''))).toEqual(['Smarter', 'protection.']);
    for (const line of model.lines) {
      for (const word of line.words) {
        for (const c of word.chars) expect(model.chars[c.i]).toBe(c.ch);
      }
    }
  });

  it('flags accent characters, including accents inside a word', () => {
    const model = buildGlyphModel(['*Smart*er']);
    const flags = model.lines[0].words[0].chars.map((c) => c.accent);
    expect(flags).toEqual([true, true, true, true, true, false, false]);
  });

  it('collapses runs of whitespace and trims line edges', () => {
    const model = buildGlyphModel(['  A   B  ']);
    expect(model.text).toBe('A B');
    expect(model.lines[0].words).toHaveLength(2);
  });

  it('accepts a single string and skips empty lines', () => {
    expect(buildGlyphModel('One line').text).toBe('One line');
    const model = buildGlyphModel(['First', '', '   ', 'Second']);
    expect(model.lines).toHaveLength(2);
    expect(model.text).toBe('First Second');
  });

  it('returns an empty model for missing input', () => {
    expect(buildGlyphModel(undefined)).toEqual({ lines: [], chars: [], text: '' });
    expect(buildGlyphModel([])).toEqual({ lines: [], chars: [], text: '' });
  });

  it('produces plans whose spaces line up with word gaps and line breaks', () => {
    const model = buildGlyphModel(['Enabling', 'a *secure* cyberspace']);
    const plan = createDecodePlan(model.chars, { seed: 1 });
    model.chars.forEach((ch, i) => expect(plan[i] === 0).toBe(ch === ' '));
  });
});
