// Recovery from missing code-split chunks (e.g. a redeploy replaced the hashed
// files that a long-open tab still refers to).

const RELOAD_KEY = 'iv-chunk-reload';

/** True for errors raised when a lazily loaded chunk cannot be fetched. */
export function isChunkLoadError(error) {
  const msg = String(error?.message || error || '');
  return /dynamically imported module|Importing a module script failed|error loading dynamically imported module|Failed to fetch/i.test(msg);
}

/** Reloads the page once per session; returns false if it already tried. */
export function reloadOnceForStaleChunks() {
  try {
    if (sessionStorage.getItem(RELOAD_KEY) === '1') return false;
    sessionStorage.setItem(RELOAD_KEY, '1');
  } catch {
    return false;
  }
  window.location.reload();
  return true;
}

/** Called after a successful load so a later deployment can trigger one reload again. */
export function clearChunkReloadFlag() {
  try {
    sessionStorage.removeItem(RELOAD_KEY);
  } catch {
    /* storage unavailable */
  }
}
