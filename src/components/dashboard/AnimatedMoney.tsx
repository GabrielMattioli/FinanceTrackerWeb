import { useEffect, useState } from 'react';
import { formatMoney } from '../../utils/formatters';

/** Fast start, gentle landing: the number races up and settles on its value. */
const easeOutExpo = (t: number) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));

/**
 * Counts from zero up to `target` once, after `delayMs`, when `enabled`.
 * Disabled, it is just the target. Follows `target` if it changes mid-count.
 */
function useCountUp(target: number, enabled: boolean, delayMs = 0, durationMs = 1100): number {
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

interface AnimatedMoneyProps {
  value: number;
  currency: string;
  /** Count up from zero (the dashboard's first entrance); otherwise show the value as is. */
  animate?: boolean;
  delayMs?: number;
}

/** A money amount that can count up. Screen readers get the final amount only. */
export function AnimatedMoney({ value, currency, animate = false, delayMs = 0 }: AnimatedMoneyProps) {
  const shown = useCountUp(value, animate, delayMs);
  if (!animate) return <>{formatMoney(value, currency)}</>;
  return (
    <>
      <span aria-hidden="true">{formatMoney(shown, currency)}</span>
      <span className="sr-only">{formatMoney(value, currency)}</span>
    </>
  );
}
