import { useAppStore } from '../lib/store.js';

/**
 * True once the page is actually visible: the startup sequence has handed over
 * and no route-transition panel is covering it. Hero animations wait for this
 * so they are never played behind an overlay.
 */
export function usePageLive() {
  const intro = useAppStore((s) => s.intro);
  const transition = useAppStore((s) => s.transition);
  return intro === 'done' && transition !== 'cover' && transition !== 'hold';
}

export default usePageLive;
