import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { technologyPartners } from './technologyPartners.js';

const logoFile = (src) => fileURLToPath(new URL(`../../public${src}`, import.meta.url));

describe('technology partners', () => {
  it('lists the ten client-confirmed brands in order', () => {
    expect(technologyPartners.heading).toBe('Our Technology Partners');
    expect(technologyPartners.brands.map((b) => b.name)).toEqual([
      'Creative Newtech Limited',
      'Zicom',
      'Infinova',
      'Matrix',
      'Sparsh',
      'AT&T',
      'Honeywell',
      'Ravel',
      'Securitron',
      'Dahua',
    ]);
    expect(new Set(technologyPartners.brands.map((b) => b.id)).size).toBe(10);
  });

  it('has a local logo per brand whose declared size matches the file, so proportions hold', async () => {
    for (const { id, logo } of technologyPartners.brands) {
      const { width, height } = await sharp(readFileSync(logoFile(logo.src))).metadata();
      expect({ width, height }, id).toEqual({ width: logo.width, height: logo.height });
    }
  });
});
