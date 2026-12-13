/**
 * Device-level preferences for the opening intro, plus the "already played in this
 * launch" flag. Kept in web storage (not Supabase): the intro runs before we even know
 * who is signed in, and whether a device plays sound is a per-device choice.
 */

export interface IntroPrefs {
  /** Play the intro when the app is opened. */
  enabled: boolean;
  /** Play the intro's sound (when the browser allows audio). */
  sound: boolean;
}

const PREFS_KEY = 'ft-intro';
const PLAYED_KEY = 'ft-intro-played';
const REPLAY_EVENT = 'ft:intro-replay';

export const DEFAULT_INTRO_PREFS: IntroPrefs = { enabled: true, sound: true };

export function readIntroPrefs(): IntroPrefs {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_INTRO_PREFS;
    const parsed = JSON.parse(raw) as Partial<IntroPrefs>;
    return {
      enabled: typeof parsed.enabled === 'boolean' ? parsed.enabled : DEFAULT_INTRO_PREFS.enabled,
      sound: typeof parsed.sound === 'boolean' ? parsed.sound : DEFAULT_INTRO_PREFS.sound,
    };
  } catch {
    return DEFAULT_INTRO_PREFS;
  }
}

export function writeIntroPrefs(prefs: IntroPrefs): void {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Storage blocked: the choice simply won't survive a reload.
  }
}

/**
 * sessionStorage lives as long as the tab / installed-app window, so the intro plays once
 * per launch and not again on every reload.
 */
export function hasPlayedThisLaunch(): boolean {
  try {
    return sessionStorage.getItem(PLAYED_KEY) === '1';
  } catch {
    return false;
  }
}

export function markPlayedThisLaunch(): void {
  try {
    sessionStorage.setItem(PLAYED_KEY, '1');
  } catch {
    // Without storage the intro would replay on reload; harmless.
  }
}

function prefersReducedMotion(): boolean {
  return typeof window.matchMedia === 'function'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Whether the intro should play now that the app is opening. Pure: safe in a state initializer. */
export function shouldPlayOnLaunch(): boolean {
  if (typeof window === 'undefined') return false;
  if (!readIntroPrefs().enabled) return false;
  if (hasPlayedThisLaunch()) return false;
  if (prefersReducedMotion()) return false;
  // Opened in a background tab: nobody is watching, go straight to the app.
  if (document.visibilityState === 'hidden') return false;
  return true;
}

/** Asks the mounted intro host to play the intro again (the Settings preview button). */
export function requestIntroReplay(): void {
  window.dispatchEvent(new Event(REPLAY_EVENT));
}

export function onIntroReplay(handler: () => void): () => void {
  window.addEventListener(REPLAY_EVENT, handler);
  return () => window.removeEventListener(REPLAY_EVENT, handler);
}
