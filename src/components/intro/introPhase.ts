import { useSyncExternalStore } from 'react';
import { shouldPlayOnLaunch } from './introPrefs';

/**
 * Where the opening intro is, shared with the pages under it:
 * - playing: the title card covers the app;
 * - revealing: it is leaving (flying into the sidebar logo, or fading), the app shows through;
 * - idle: no intro on screen.
 * The dashboard waits for "revealing" to mount its content, so its entrance plays where it
 * can be seen instead of behind the card.
 */
export type IntroPhase = 'idle' | 'playing' | 'revealing';

// Decided once, when the app's code first loads: that is the "launch".
let phase: IntroPhase = shouldPlayOnLaunch() ? 'playing' : 'idle';
const listeners = new Set<() => void>();

export function getIntroPhase(): IntroPhase {
  return phase;
}

export function setIntroPhase(next: IntroPhase): void {
  if (phase === next) return;
  phase = next;
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** False while the intro still covers the app. */
export function useAppRevealed(): boolean {
  return useSyncExternalStore(subscribe, () => phase !== 'playing');
}
