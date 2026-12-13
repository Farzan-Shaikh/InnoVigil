import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { PHASE1_REDS } from './testing.js';

const root = new URL('../../', import.meta.url);
const file = (p) => new URL(p, root);
const read = (p) => readFileSync(file(p), 'utf8');

const SVGS = [
  'public/brand/innovigil-logo-primary.svg',
  'public/brand/innovigil-logo-on-dark.svg',
  'public/brand/innovigil-logo-mono-light.svg',
  'public/brand/innovigil-logo-mono-dark.svg',
  'public/brand/innovigil-logo-compact-on-dark.svg',
  'public/brand/innovigil-crest.svg',
  'public/brand/innovigil-crest-mono-light.svg',
  'public/brand/innovigil-crest-mono-dark.svg',
  'public/favicon.svg',
];

const pngSize = (p) => {
  const b = readFileSync(file(p));
  expect(b.subarray(1, 4).toString()).toBe('PNG');
  return [b.readUInt32BE(16), b.readUInt32BE(20)];
};

describe('static brand files (npm run brand)', () => {
  it.each(SVGS)('%s exists and is a labelled SVG', (p) => {
    const svg = read(p);
    expect(svg).toContain('<svg xmlns="http://www.w3.org/2000/svg"');
    if (!p.endsWith('favicon.svg')) expect(svg).toMatch(/<title>InnoVigil( Technologies)?<\/title>/);
    expect(svg).not.toMatch(/NaN|undefined/);
  });

  it('removes the Phase-1 concept files', () => {
    for (const f of ['innovigil-logo-flat.svg', 'innovigil-logo-flat-on-light.svg', 'innovigil-monogram.svg', 'innovigil-monogram-mono.svg']) {
      expect(existsSync(file(`public/brand/${f}`)), f).toBe(false);
    }
  });

  it('keeps the original logo byte-identical to the reference', () => {
    const hash = (p) => createHash('sha256').update(readFileSync(file(p))).digest('hex');
    expect(hash('public/brand/original/innovigil-original-logo.jpeg')).toBe(hash('references/logo.jpeg'));
  });

  it('writes the icons and the Open Graph image at their sizes', () => {
    expect(pngSize('public/apple-touch-icon.png')).toEqual([180, 180]);
    expect(pngSize('public/icon-192.png')).toEqual([192, 192]);
    expect(pngSize('public/icon-512.png')).toEqual([512, 512]);
    expect(pngSize('public/brand/og-image.png')).toEqual([1200, 630]);
  });

  it('declares a navy web app manifest with any and maskable icons', () => {
    const m = JSON.parse(read('public/site.webmanifest'));
    expect(m.theme_color).toBe('#06152E');
    expect(m.background_color).toBe('#06152E');
    expect(m.icons.some((i) => i.purpose === 'maskable' && i.src === '/icon-512.png')).toBe(true);
    expect(m.icons.filter((i) => i.purpose === 'any')).toHaveLength(2);
  });

  it('contains no Phase-1 red in any brand source or SVG file', () => {
    const sources = [
      ...readdirSync(file('src/brand/')).filter((f) => f.endsWith('.js') && !f.endsWith('.test.js') && f !== 'testing.js').map((f) => `src/brand/${f}`),
      ...readdirSync(file('src/brand/generated/')).map((f) => `src/brand/generated/${f}`),
      ...readdirSync(file('src/components/brand/')).filter((f) => !f.endsWith('.test.js')).map((f) => join('src/components/brand', f)),
      ...SVGS,
    ];
    for (const p of sources) {
      const text = read(p.replace(/\\/g, '/')).toUpperCase();
      for (const red of PHASE1_REDS) expect(text.includes(red), `${p} contains ${red}`).toBe(false);
    }
  });
});
