/*
 * Adaptive drawing-buffer ratio for the shared WebGL stage.
 *
 * Replaces drei's <PerformanceMonitor>, which counted frames per wall-clock
 * second. The stage skips frames on purpose (about 15 fps while a frosted
 * section fills the screen, on-demand frames with reduced motion, none behind
 * opaque sections), and the monitor read those as a slow GPU: every 2.5 s of
 * frosted scrolling lowered the ratio by 0.25, down to 0.85.
 *
 * The governor is fed only the intervals between frames the stage renders
 * continuously. It steps between `target` and `floor` (0.25 per step, and
 * never below the floor because of an ordinary slowdown) and drops to
 * `emergency` only after a sustained collapse at the floor. See
 * resolutionPolicy() in src/lib/device.js for the numbers.
 */

export const DPR_STEP = 0.25;
const WINDOW_MS = 1000; // one fps reading per second of live frames
const WARMUP_MS = 1500; // shader compiles and uploads after a start or mode change
const SETTLE_MS = 600; // after a resize of the drawing buffer
const MAX_INTERVAL = 250; // longer gaps are stalls or pauses: the window restarts
const DECLINE_FPS = 45;
const INCLINE_FPS = 57;
const COLLAPSE_FPS = 22;

/**
 * @param {{ target: number, floor: number, emergency?: number }} policy
 * @returns {{ readonly dpr: number, reset(): void, sample(intervalMs: number): number | null }}
 */
export function createDprGovernor({ target, floor, emergency = floor }, { step = DPR_STEP } = {}) {
  const low = Math.min(floor, target);
  const lowest = Math.min(emergency, low);
  let dpr = target;
  let warm = WARMUP_MS;
  let acc = 0;
  let frames = 0;
  let slow = 0;
  let fast = 0;
  let collapsed = 0;
  let flips = 0;
  let lastDir = 0;
  let rescued = false;

  const restartWindow = () => {
    acc = 0;
    frames = 0;
  };

  function move(next, dir) {
    if (lastDir && dir !== lastDir) flips += 1;
    lastDir = dir;
    dpr = Math.round(next * 100) / 100;
    slow = 0;
    fast = 0;
    collapsed = 0;
    warm = SETTLE_MS;
    restartWindow();
    return dpr;
  }

  return {
    get dpr() {
      return dpr;
    },
    /** Call when continuous rendering (re)starts. */
    reset() {
      warm = WARMUP_MS;
      slow = 0;
      fast = 0;
      collapsed = 0;
      restartWindow();
    },
    /** Feeds one frame interval in ms. Returns the new ratio when it changes, otherwise null. */
    sample(interval) {
      if (!(interval > 0) || interval > MAX_INTERVAL) {
        restartWindow();
        return null;
      }
      if (warm > 0) {
        warm -= interval;
        return null;
      }
      acc += interval;
      frames += 1;
      if (acc < WINDOW_MS) return null;
      const fps = (frames * 1000) / acc;
      restartWindow();
      slow = fps < DECLINE_FPS ? slow + 1 : 0;
      fast = fps >= INCLINE_FPS ? fast + 1 : 0;
      collapsed = fps < COLLAPSE_FPS ? collapsed + 1 : 0;
      if (dpr > low && slow >= 2) return move(Math.max(low, dpr - step), -1);
      if (dpr <= low && !rescued && lowest < low && collapsed >= 3) {
        rescued = true;
        return move(lowest, -1);
      }
      if (!rescued && dpr < target && fast >= 4 && flips < 3) return move(Math.min(target, dpr + step), 1);
      return null;
    },
  };
}
