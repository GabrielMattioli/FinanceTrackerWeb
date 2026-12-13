import { formatMoney } from '../../utils/formatters';
import { useCountUp } from '../../hooks/useCountUp';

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
