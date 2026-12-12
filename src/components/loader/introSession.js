// Decides once per page load whether the startup sequence plays.
// Plays on the first visit of a browser session; ?intro=1 / ?intro=0 override.

export const INTRO_SESSION_KEY = 'iv-intro-v1';

let decision = null;

export function shouldPlayIntro() {
  if (decision !== null) return decision;
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get('intro') === '1') decision = true;
    else if (params.get('intro') === '0') decision = false;
    else decision = window.sessionStorage.getItem(INTRO_SESSION_KEY) !== '1';
  } catch {
    decision = true;
  }
  return decision;
}

export function markIntroSeen() {
  try {
    window.sessionStorage.setItem(INTRO_SESSION_KEY, '1');
  } catch {
    /* private mode: the sequence replays next visit, which is acceptable */
  }
}
