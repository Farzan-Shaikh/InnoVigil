import { describe, expect, it } from 'vitest';
import { sentenceCase } from './sentenceCase.js';

describe('sentenceCase', () => {
  it('lowers ordinary capitalised words after the first', () => {
    expect(sentenceCase('Real Estate & Construction')).toBe('Real estate & construction');
    expect(sentenceCase('Logistics & Warehousing')).toBe('Logistics & warehousing');
    expect(sentenceCase('Command & Control')).toBe('Command & control');
    expect(sentenceCase('Video Door Phones')).toBe('Video door phones');
  });

  it('keeps acronyms and mixed-case names', () => {
    expect(sentenceCase('Corporate & IT')).toBe('Corporate & IT');
    expect(sentenceCase('CCTV Surveillance')).toBe('CCTV surveillance');
    expect(sentenceCase('AI Video Analytics')).toBe('AI video analytics');
    expect(sentenceCase('IoT Solutions')).toBe('IoT solutions');
    expect(sentenceCase('Maintenance contracts (AMC & CMC)')).toBe('Maintenance contracts (AMC & CMC)');
  });

  it('leaves sentence-case titles and empty values unchanged', () => {
    expect(sentenceCase('Fire & life safety')).toBe('Fire & life safety');
    expect(sentenceCase('')).toBe('');
    expect(sentenceCase(undefined)).toBe('');
  });
});
