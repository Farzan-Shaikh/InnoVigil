import { describe, expect, it } from 'vitest';
import { coverFactor, parseRatio, scaleSizes } from './sizes.js';

describe('cover-aware sizes', () => {
  it('needs no scaling when the photograph is no wider in proportion than the frame', () => {
    expect(coverFactor(2400, 1600, 3, 2)).toBe(1);
    expect(coverFactor(2400, 1800, 3, 2)).toBe(1); // 4:3 photograph in a 3:2 frame: cropped top and bottom
  });

  it('scales by how far cover draws the image past the frame', () => {
    expect(coverFactor(2400, 1600, 4, 5)).toBeCloseTo(1.875, 6);
    expect(coverFactor(2400, 1600, 4, 3)).toBeCloseTo(1.125, 6);
    expect(coverFactor(1312, 1199, 4, 5)).toBeCloseTo(1.3678, 3);
  });

  it('parses ratios from props and class names', () => {
    expect(parseRatio('4/5')).toEqual([4, 5]);
    expect(parseRatio('aspect-[4/5]')).toEqual([4, 5]);
    expect(parseRatio('natural')).toBeNull();
  });

  it('scales every length, keeping the media conditions', () => {
    expect(scaleSizes('(min-width: 1024px) 21vw, (min-width: 640px) 44vw, 6rem', 1.125)).toBe(
      '(min-width: 1024px) calc((21vw) * 1.125), (min-width: 640px) calc((44vw) * 1.125), calc((6rem) * 1.125)',
    );
    expect(scaleSizes('calc(47.8vw - 1.8rem)', 2)).toBe('calc((47.8vw - 1.8rem) * 2)');
    expect(scaleSizes('100vw', 1)).toBe('100vw');
  });
});
