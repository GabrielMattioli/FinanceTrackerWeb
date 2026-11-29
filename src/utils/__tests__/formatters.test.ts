import { describe, expect, it } from 'vitest';
import { formatDate, formatMoney, formatSignedMoney } from '../formatters';

// Intl separates symbol and number with U+00A0; normalize it for readable expectations.
const NBSP = String.fromCharCode(0xa0);
const plain = (s: string) => s.split(NBSP).join(' ');

describe('formatMoney', () => {
  it('formats with the currency symbol and pt-BR separators', () => {
    expect(plain(formatMoney(1645.99, 'EUR'))).toBe('€ 1.645,99');
    expect(plain(formatMoney(-12, 'EUR'))).toBe('-€ 12,00');
    expect(plain(formatMoney('10.5', 'BRL'))).toBe('R$ 10,50');
  });

  it('falls back for invalid input or unknown currencies', () => {
    expect(formatMoney('abc', 'EUR')).toBe('-');
    expect(plain(formatMoney(1, 'XYZ1'))).toBe('€ 1,00');
  });
});

describe('formatSignedMoney', () => {
  it('always shows the sign except for zero', () => {
    expect(plain(formatSignedMoney(10, 'EUR'))).toBe('+€ 10,00');
    expect(plain(formatSignedMoney(-10, 'EUR'))).toBe('-€ 10,00');
    expect(plain(formatSignedMoney(0, 'EUR'))).toBe('€ 0,00');
  });
});

describe('formatDate', () => {
  it('converts ISO dates and leaves other values alone', () => {
    expect(formatDate('2026-11-05')).toBe('05/11/2026');
    expect(formatDate('ontem')).toBe('ontem');
    expect(formatDate(null)).toBe('');
  });
});
