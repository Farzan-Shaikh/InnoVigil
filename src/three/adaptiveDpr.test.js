import { describe, expect, it } from 'vitest';
import { createDprGovernor } from './adaptiveDpr.js';

/** Feeds `seconds` of frames at `fps`; returns every ratio change. */
function run(governor, fps, seconds) {
  const changes = [];
  const frames = Math.round(fps * seconds);
  for (let i = 0; i < frames; i += 1) {
    const next = governor.sample(1000 / fps);
    if (next !== null) changes.push(next);
  }
  return changes;
}

describe('createDprGovernor', () => {
  it('starts at the target and holds it while frames are fast', () => {
    const g = createDprGovernor({ target: 2.5, floor: 2, emergency: 1.5 });
    expect(run(g, 60, 10)).toEqual([]);
    expect(g.dpr).toBe(2.5);
  });

  it('steps down to the floor on a sustained slowdown, never below it', () => {
    const g = createDprGovernor({ target: 2.5, floor: 2, emergency: 1.5 });
    run(g, 35, 20);
    expect(g.dpr).toBe(2);
  });

  it('drops to the emergency ratio only after a collapse at the floor', () => {
    const g = createDprGovernor({ target: 2.5, floor: 2, emergency: 1.5 });
    run(g, 30, 20); // slow but not collapsed
    expect(g.dpr).toBe(2);
    run(g, 12, 10);
    expect(g.dpr).toBe(1.5);
  });

  it('keeps the floor on a software rasteriser (emergency equals floor)', () => {
    const g = createDprGovernor({ target: 2.5, floor: 2, emergency: 2 });
    run(g, 8, 30);
    expect(g.dpr).toBe(2);
  });

  it('ignores stalls and pauses longer than 250 ms (throttled or paused frame loops)', () => {
    const g = createDprGovernor({ target: 2, floor: 1, emergency: 1 });
    // Fifteen-fps-style gaps from an intentionally throttled loop would be 66 ms;
    // the stage never feeds those. Long gaps (pauses) must not count either.
    for (let i = 0; i < 100; i += 1) expect(g.sample(400)).toBeNull();
    expect(g.dpr).toBe(2);
  });

  it('climbs back toward the target when frames are fast again', () => {
    const g = createDprGovernor({ target: 2, floor: 1, emergency: 1 });
    run(g, 30, 12);
    const low = g.dpr;
    expect(low).toBeLessThan(2);
    run(g, 60, 20);
    expect(g.dpr).toBeGreaterThan(low);
    expect(g.dpr).toBeLessThanOrEqual(2);
  });

  it('skips a warm-up after reset', () => {
    const g = createDprGovernor({ target: 2, floor: 1, emergency: 1 });
    g.reset();
    expect(run(g, 20, 1.4)).toEqual([]);
  });
});
