import { useEffect, useState } from 'react';

/** Fast start, gentle landing: the number races up and settles on its value. */
const easeOutExpo = (t: number) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));

/**
 * Counts from zero up to `target` once, after `delayMs`, when `enabled`.
 * Disabled, it is just the target. Follows `target` if it changes mid-count.
 */
export function useCountUp(target: number, enabled: boolean, delayMs = 0, durationMs = 1100): number {
  const [progress, setProgress] = useState(enabled ? 0 : 1);

  useEffect(() => {
    if (!enabled) return;
    let frame = 0;
    const start = performance.now() + delayMs;
    const tick = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - start) / durationMs));
      setProgress(t);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [enabled, delayMs, durationMs]);

  return enabled ? target * easeOutExpo(progress) : target;
}

export const prefersReducedMotion = (): boolean =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;
