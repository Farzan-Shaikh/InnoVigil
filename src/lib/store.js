import { useSyncExternalStore } from 'react';

/*
 * Minimal app-wide store (no dependency). React components subscribe with
 * useAppStore(selector); non-React code (the WebGL stage, GSAP timelines) reads
 * appStore.get() and writes appStore.set().
 */

function createStore(initial) {
  let state = initial;
  const listeners = new Set();
  return {
    get: () => state,
    set(patch) {
      const next = typeof patch === 'function' ? patch(state) : patch;
      let changed = false;
      for (const key in next) {
        if (!Object.is(state[key], next[key])) {
          changed = true;
          break;
        }
      }
      if (!changed) return;
      state = { ...state, ...next };
      for (const fn of listeners) fn();
    },
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
  };
}

export const appStore = createStore({
  // Startup sequence: 'pending' (not decided) → 'playing' → 'done'
  intro: 'pending',
  // The loader asks the stage to show the 3D emblem in its slot.
  introEmblem: false,
  // WebGL stage lifecycle: 'idle' | 'loading' | 'ready' | 'failed' | 'unsupported'
  stage: 'idle',
  // Supplied GLB: 'idle' | 'ready' | 'failed'
  cameraModel: 'idle',
  // 3D crest on the stage (geometry built in idle time, programs linked): 'idle' | 'ready'
  crest: 'idle',
  // Whether the startup sequence can still use the 3D crest: 'open' until it has
  // shown the flat emblem instead ('closed'); the crest then waits for the hand-over.
  introCrest: 'open',
  // Mobile navigation overlay
  menuOpen: false,
  // Theme of the section under the header: 'dark' | 'light'
  headerTheme: 'dark',
  // Route transition overlay: 'idle' | 'cover' (wiping in over the page) |
  // 'hold' (fully covering: the route changes underneath) | 'reveal' (wiping away)
  transition: 'idle',
  // Current pathname, mirrored for the stage (which lives outside the router tree).
  // Updated in the same React commit as the page itself (a layout effect).
  pathname: '/',
});

export function useAppStore(selector) {
  return useSyncExternalStore(
    appStore.subscribe,
    () => selector(appStore.get()),
    () => selector(appStore.get()),
  );
}

/** Resolves once `predicate(state)` is true (or after `timeout` ms). */
export function waitFor(predicate, timeout = 0) {
  return new Promise((resolve) => {
    if (predicate(appStore.get())) {
      resolve(true);
      return;
    }
    let timer = 0;
    const unsubscribe = appStore.subscribe(() => {
      if (predicate(appStore.get())) {
        unsubscribe();
        clearTimeout(timer);
        resolve(true);
      }
    });
    if (timeout > 0) {
      timer = setTimeout(() => {
        unsubscribe();
        resolve(false);
      }, timeout);
    }
  });
}
