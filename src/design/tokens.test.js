import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { colors } from './tokens.js';

const css = readFileSync(fileURLToPath(new URL('../styles/tokens.css', import.meta.url)), 'utf8');

const cssToken = (name) => {
  const m = css.match(new RegExp(`--color-${name}:\\s*(#[0-9a-fA-F]{6})`));
  return m ? m[1].toLowerCase() : null;
};

// JS key → CSS token name
const pairs = {
  navy975: 'navy-975',
  navy950: 'navy-950',
  navy900: 'navy-900',
  navy800: 'navy-800',
  navy700: 'navy-700',
  blue600: 'blue-600',
  blue500: 'blue-500',
  blue300: 'blue-300',
  gold700: 'gold-700',
  gold600: 'gold-600',
  gold500: 'gold-500',
  gold300: 'gold-300',
  paper: 'paper',
  ink: 'ink',
  slate300: 'slate-300',
  slate400: 'slate-400',
  slate600: 'slate-600',
  danger: 'danger',
};

const lum = (hex) => {
  const v = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const [r, g, b] = v.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

describe('design tokens', () => {
  it('JS mirror matches tokens.css', () => {
    for (const [js, name] of Object.entries(pairs)) expect(colors[js], name).toBe(cssToken(name));
  });

  it('text roles meet WCAG AA for small text on their surfaces', () => {
    const dark = [colors.navy950, colors.navy900];
    const light = [colors.paper, '#ffffff'];
    for (const bg of dark) {
      for (const fg of [colors.paper, colors.slate300, colors.slate400, colors.gold500, colors.blue300]) {
        expect(contrast(fg, bg), `${fg} on ${bg}`).toBeGreaterThanOrEqual(4.5);
      }
    }
    for (const bg of light) {
      for (const fg of [colors.ink, colors.slate600, colors.gold700, colors.blue600, colors.navy700, colors.danger]) {
        expect(contrast(fg, bg), `${fg} on ${bg}`).toBeGreaterThanOrEqual(4.5);
      }
    }
    // Primary button: navy text on gold fill.
    expect(contrast(colors.navy950, colors.gold500)).toBeGreaterThanOrEqual(4.5);
  });

  it('no Phase-1 red remains in the palette', () => {
    for (const red of ['#e50920', '#d1061c', '#b8061a', '#ff4d57']) {
      expect(Object.values(colors)).not.toContain(red);
      expect(css.toLowerCase()).not.toContain(red);
    }
  });
});
