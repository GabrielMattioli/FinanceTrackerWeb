import { formatSignedMoney } from '../../utils/formatters';

/** Money with an explicit sign, colored as income (>= 0) or expense (< 0). */
export function SignedAmount({ amount, currency }: { amount: number | string; currency: string }) {
  const value = Number(amount);
  if (!Number.isFinite(value)) return <span className="amount-neutral">-</span>;
  return <span className={value < 0 ? 'amount-expense' : 'amount-income'}>{formatSignedMoney(value, currency)}</span>;
}
