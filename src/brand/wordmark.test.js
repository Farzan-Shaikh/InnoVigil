import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { wordmarkModuleSource } from '../../scripts/lib/wordmark.mjs';
import {
  SUBTITLE_METRICS,
  SUBTITLE_TEXT,
  WORDMARK_BLOCK_VIEWBOX,
  WORDMARK_FONTS,
  WORDMARK_METRICS,
  WORDMARK_TEXT,
  WORDMARK_VIEWBOX,
  subtitleGlyphs,
  subtitleParts,
  wordmarkGlyphs,
  wordmarkParts,
} from './wordmark.js';
import { lockupLayout } from './lockup.js';
import { CREST_ORIGIN, CREST_VIEWBOX } from './crest.js';
import { area, subpaths } from './testing.js';

const SHAPE_ONLY = /^[MLCZ0-9.\s-]+$/;

describe('wordmark text', () => {
  it('spells InnoVigil and the legal descriptor exactly', () => {
    expect(WORDMARK_TEXT).toBe('InnoVigil');
    expect(wordmarkGlyphs.map((g) => g.char).join('')).toBe('InnoVigil');
    expect(wordmarkGlyphs.filter((g) => g.part === 'inno').map((g) => g.char).join('')).toBe('Inno');
    expect(wordmarkGlyphs.filter((g) => g.part === 'vigil').map((g) => g.char).join('')).toBe('Vigil');
    expect(SUBTITLE_TEXT).toBe('TECHNOLOGIES PRIVATE LIMITED');
    expect(subtitleGlyphs.map((g) => g.char).join('')).toBe('TECHNOLOGIESPRIVATELIMITED');
  });

  it('records the font source and licence', () => {
    expect(WORDMARK_FONTS.wordmark.family).toBe('Montserrat');
    expect(WORDMARK_FONTS.wordmark.style).toBe('Bold');
    expect(WORDMARK_FONTS.subtitle.style).toBe('SemiBold');
    expect(WORDMARK_FONTS.wordmark.licence).toBe('SIL Open Font License 1.1');
  });

  it('is up to date with the fonts and the spec (run npm run brand after changes)', () => {
    // Git stores the file with LF; a Windows checkout with core.autocrlf=true has CRLF on disk.
    const committed = readFileSync(new URL('./generated/wordmark.js', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
    expect(committed).toBe(wordmarkModuleSource());
  });
});

describe('wordmark paths', () => {
  const all = {
    inno: wordmarkParts.inno,
    vigil: wordmarkParts.vigil,
    lAccent: wordmarkParts.lAccent,
    subtitle: subtitleParts.text,
    ruleLeft: subtitleParts.ruleLeft,
    ruleRight: subtitleParts.ruleRight,
  };

  it.each(Object.entries(all))('%s uses absolute M/L/C/Z only, closed, inside the block', (_k, d) => {
    expect(SHAPE_ONLY.test(d)).toBe(true);
    expect(d).not.toMatch(/NaN|Infinity/);
    for (const s of subpaths(d)) {
      expect(s.closed).toBe(true);
      for (const [x, y] of s.points) {
        expect(x).toBeGreaterThanOrEqual(-0.01);
        expect(y).toBeGreaterThanOrEqual(-0.01);
        expect(x).toBeLessThanOrEqual(WORDMARK_BLOCK_VIEWBOX.width + 0.01);
        expect(y).toBeLessThanOrEqual(WORDMARK_BLOCK_VIEWBOX.height + 0.01);
      }
    }
  });

  it('winds outlines clockwise and counters anticlockwise (o, g, e, ...)', () => {
    for (const g of wordmarkGlyphs) {
      const subs = subpaths(g.d);
      expect(area(subs[0].points), g.char).toBeGreaterThan(0);
    }
    // o has exactly one counter wound the other way
    const o = subpaths(wordmarkGlyphs[3].d);
    expect(o).toHaveLength(2);
    expect(Math.sign(area(o[0].points))).toBe(-Math.sign(area(o[1].points)));
  });

  it('keeps the word inside its own viewBox and the subtitle centred under it', () => {
    expect(WORDMARK_METRICS.capHeight).toBe(124);
    expect(WORDMARK_METRICS.right).toBeLessThanOrEqual(WORDMARK_VIEWBOX.width);
    const centre = (WORDMARK_METRICS.left + WORDMARK_METRICS.right) / 2;
    expect((SUBTITLE_METRICS.textLeft + SUBTITLE_METRICS.textRight) / 2).toBeCloseTo(centre, 1);
    expect(SUBTITLE_METRICS.capTop).toBeGreaterThan(WORDMARK_METRICS.baseline);
  });
});

describe('lockup layout', () => {
  it('reproduces the original layout for the primary lockup', () => {
    const L = lockupLayout({ subtitle: true });
    // the crest keeps its place on the original artwork
    expect(L.origin.x).toBe(CREST_ORIGIN.x);
    expect(L.origin.y).toBe(CREST_ORIGIN.y);
    expect(L.viewBox.height).toBe(CREST_VIEWBOX.height);
    // divider between the crest and the wordmark
    expect(L.divider.x).toBeGreaterThan(L.crest.x + CREST_VIEWBOX.width - 1);
    expect(L.wordmark.x).toBeGreaterThan(L.divider.x + L.divider.width);
    for (const v of Object.values(L.viewBox)) expect(Number.isFinite(v)).toBe(true);
  });

  it('centres the compact wordmark on the crest and drops the subtitle', () => {
    const L = lockupLayout({ subtitle: false });
    const capMid = L.wordmark.y + (WORDMARK_METRICS.capTop + WORDMARK_METRICS.capHeight / 2) * L.wordmark.scale;
    const crestMid = L.crest.y + CREST_VIEWBOX.height / 2;
    expect(Math.abs(capMid - crestMid)).toBeLessThan(5);
    expect(L.subtitle).toBe(false);
    expect(L.divider.y + L.divider.height / 2).toBeCloseTo(capMid, 1);
  });
});
