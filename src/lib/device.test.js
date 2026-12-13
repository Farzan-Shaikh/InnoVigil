import { describe, expect, it } from 'vitest';
import { resolutionPolicy, wantsAntialias } from './device.js';

const policy = (dpr, handheld, tier = 'mid', software = false) => resolutionPolicy({ dpr, handheld, tier, software });

describe('resolutionPolicy', () => {
  it('targets min(dpr, 2.5) on phones and never declines below 2 on dense screens', () => {
    // iPhone (3x), iOS Safari reports 4 cores → 'mid' quality, full resolution policy.
    expect(policy(3, true)).toEqual({ target: 2.5, floor: 2, emergency: 1.5 });
    // Android 3.5x and 2.625x.
    expect(policy(3.5, true, 'high')).toEqual({ target: 2.5, floor: 2, emergency: 1.5 });
    expect(policy(2.625, true)).toEqual({ target: 2.5, floor: 2, emergency: 1.5 });
  });

  it('keeps 75 % of the target as the floor on less dense handhelds', () => {
    expect(policy(2, true)).toEqual({ target: 2, floor: 1.5, emergency: 1.5 });
    expect(policy(1.5, true)).toEqual({ target: 1.5, floor: 1.13, emergency: 1.13 });
    expect(policy(1, true)).toEqual({ target: 1, floor: 1, emergency: 1 });
  });

  it('caps low-tier handhelds at 2 without going below 2 on dense screens', () => {
    expect(policy(3, true, 'low')).toEqual({ target: 2, floor: 2, emergency: 1.5 });
  });

  it('targets min(dpr, 2) on desktop with a floor of 1', () => {
    expect(policy(1, false, 'high')).toEqual({ target: 1, floor: 1, emergency: 1 });
    expect(policy(2, false, 'high')).toEqual({ target: 2, floor: 1, emergency: 1 });
    expect(policy(3, false, 'high')).toEqual({ target: 2, floor: 1, emergency: 1 });
    expect(policy(1.25, false, 'mid')).toEqual({ target: 1.25, floor: 1, emergency: 1 });
    // Zoomed-out desktop browsers report a ratio below 1.
    expect(policy(0.8, false, 'high')).toEqual({ target: 0.8, floor: 0.8, emergency: 0.8 });
  });

  it('never drops below the floor on a software rasteriser (test runs)', () => {
    expect(policy(3, true, 'mid', true)).toEqual({ target: 2.5, floor: 2, emergency: 2 });
  });
});

describe('wantsAntialias', () => {
  it('stays on except for low-tier devices that already render ≥ 2 px per CSS px', () => {
    expect(wantsAntialias('high', 1)).toBe(true);
    expect(wantsAntialias('mid', 2.5)).toBe(true);
    expect(wantsAntialias('low', 1.5)).toBe(true);
    expect(wantsAntialias('low', 2)).toBe(false);
  });
});
