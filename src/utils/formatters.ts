/**
 * Display formatting for money and dates (pt-BR). Pure functions; the colored
 * +/- amount lives in components/ui/SignedAmount.
 */

const LOCALE = 'pt-BR';
const FALLBACK_CURRENCY = 'EUR';
const formatterCache = new Map<string, Intl.NumberFormat>();

function moneyFormatter(currency: string, signed: boolean): Intl.NumberFormat {
  const key = `${currency}|${signed}`;
  let formatter = formatterCache.get(key);
  if (!formatter) {
    try {
      formatter = new Intl.NumberFormat(LOCALE, {
        style: 'currency',
        currency,
        signDisplay: signed ? 'exceptZero' : 'auto',
      });
    } catch {
      // Unknown currency code: fall back instead of crashing the page.
      formatter = moneyFormatter(FALLBACK_CURRENCY, signed);
    }
    formatterCache.set(key, formatter);
  }
  return formatter;
}

const toNumber = (amount: number | string): number | null => {
  const value = Number(amount);
  return Number.isFinite(value) ? value : null;
};

/** "€ 1.234,56" / "-€ 12,00"; "-" for values that aren't numbers. */
export function formatMoney(amount: number | string, currency: string = FALLBACK_CURRENCY): string {
  const value = toNumber(amount);
  return value === null ? '-' : moneyFormatter(currency, false).format(value);
}

/** Always shows the sign: "+€ 10,00" / "-€ 10,00" (zero has no sign). */
export function formatSignedMoney(amount: number | string, currency: string = FALLBACK_CURRENCY): string {
  const value = toNumber(amount);
  return value === null ? '-' : moneyFormatter(currency, true).format(value);
}

/** 'YYYY-MM-DD' -> 'DD/MM/YYYY'; anything else is returned unchanged. */
export function formatDate(dateStr: string | null | undefined): string {
  if (!dateStr) return '';
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(dateStr);
  return match ? `${match[3]}/${match[2]}/${match[1]}` : dateStr;
}
