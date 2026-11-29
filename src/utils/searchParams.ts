/** Helpers for reading typed values out of URLSearchParams. */

export function parseIntOr(value: string | null, fallback: number): number {
  const parsed = value === null ? Number.NaN : Number.parseInt(value, 10);
  return Number.isNaN(parsed) ? fallback : parsed;
}

export function oneOf<T extends string>(value: string | null, allowed: readonly T[], fallback: T): T {
  return allowed.includes(value as T) ? (value as T) : fallback;
}

export function clampMonth(month: number): number {
  return Math.min(12, Math.max(1, month));
}
