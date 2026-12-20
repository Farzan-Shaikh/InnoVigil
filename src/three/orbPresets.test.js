import { describe, expect, it } from 'vitest';
import { ORB_COUNT_DESKTOP, ORB_COUNT_MOBILE, ORB_PRESETS, getPreset } from './orbPresets.js';

// Distance from an orb (an ellipse in normalised viewport units) to a zone,
// measured in y units after scaling x by the aspect ratio (the orb is round on screen).
function gap(orb, zone, aspect, radius) {
  const cx = orb.x * aspect;
  const nx = Math.min(Math.max(cx, zone.x0 * aspect), zone.x1 * aspect);
  const ny = Math.min(Math.max(orb.y, zone.y0), zone.y1);
  return Math.hypot(cx - nx, orb.y - ny) - radius;
}

describe('orb presets', () => {
  it('stay within the orb count of each device class', () => {
    for (const name of ORB_PRESETS) {
      expect(getPreset(name, false).length, name).toBeLessThanOrEqual(ORB_COUNT_DESKTOP);
      expect(getPreset(name, true).length, name).toBeLessThanOrEqual(ORB_COUNT_MOBILE);
    }
  });

  it('keep the header band clear (deformation included) or sit beyond a side edge', () => {
    for (const mobile of [false, true]) {
      for (const name of ORB_PRESETS) {
        for (const o of getPreset(name, mobile)) expect(o.y + 2.8 * o.s <= 0.8 || Math.abs(o.x) >= 1, `${name} ${JSON.stringify(o)}`).toBe(true);
      }
    }
  });

  it('desktop hero: nothing behind the headline, lede and actions, or the camera slot', () => {
    // Text group and camera slot at 1366×768 … 1920×1080 (aspect 1.6 … 2).
    const text = { x0: -0.96, x1: -0.1, y0: -0.7, y1: 0.6 };
    const slot = { x0: 0, x1: 0.93, y0: -0.72, y1: 0.52 };
    for (const aspect of [1.6, 1.78, 1.98]) {
      for (const o of getPreset('hero', false)) {
        expect(gap(o, text, aspect, 2.8 * o.s), `text ${aspect} ${JSON.stringify(o)}`).toBeGreaterThan(0);
        expect(gap(o, slot, aspect, 2 * o.s), `slot ${aspect} ${JSON.stringify(o)}`).toBeGreaterThan(0);
      }
    }
  });

  it('phone hero: nothing behind the camera or the copy', () => {
    // Camera slot above the headline, lede and actions (320×568 … 430×932, portrait).
    const zone = { x0: -0.9, x1: 0.9, y0: -0.56, y1: 0.86 };
    for (const aspect of [0.46, 0.5, 0.56]) {
      for (const o of getPreset('hero', true)) expect(gap(o, zone, aspect, 2.8 * o.s), `${aspect} ${JSON.stringify(o)}`).toBeGreaterThan(0);
    }
  });

  it('falls back to quiet for unknown names', () => {
    expect(getPreset('nope', false)).toBe(getPreset('quiet', false));
  });
});
