import { describe, expect, it } from 'vitest';
import {
  assertSupportedFormat,
  buildTransactions,
  decodeCsvBytes,
  detectColumns,
  matchCategory,
  parseAmount,
  parseCsv,
  parseDate,
  removeExisting,
} from '../csvImport';

describe('parseCsv', () => {
  it('handles quotes, escaped quotes, delimiters and line breaks inside quotes', () => {
    const text = 'a;b;c\r\n"x;1";"he said ""hi""";"line1\nline2"\r\n';
    expect(parseCsv(text)).toEqual([
      ['a', 'b', 'c'],
      ['x;1', 'he said "hi"', 'line1\nline2'],
    ]);
  });

  it('strips a BOM, drops empty rows and detects comma delimiters', () => {
    const text = '﻿Date,Amount\n\n2026-01-02,-5.00\n,\n';
    expect(parseCsv(text)).toEqual([
      ['Date', 'Amount'],
      ['2026-01-02', '-5.00'],
    ]);
  });
});

describe('decodeCsvBytes', () => {
  it('falls back to Windows-1252 for non-UTF-8 files (Sparkasse)', () => {
    // "Empfänger" in Windows-1252: ä = 0xE4
    const bytes = new Uint8Array([0x45, 0x6d, 0x70, 0x66, 0xe4, 0x6e, 0x67, 0x65, 0x72]);
    expect(decodeCsvBytes(bytes.buffer)).toBe('Empfänger');
  });

  it('keeps UTF-8 content intact', () => {
    const bytes = new TextEncoder().encode('Descrição');
    expect(decodeCsvBytes(bytes.buffer as ArrayBuffer)).toBe('Descrição');
  });
});

describe('parseDate', () => {
  it.each([
    ['2026-03-07', '2026-03-07'],
    ['2026-3-7', '2026-03-07'],
    ['07/03/2026', '2026-03-07'],
    ['07.03.26', '2026-03-07'],
  ])('%s -> %s', (raw, expected) => {
    expect(parseDate(raw)).toBe(expected);
  });

  it.each(['31/02/2026', '2026-13-01', 'ontem', ''])('rejects %s', (raw) => {
    expect(parseDate(raw)).toBeNull();
  });
});

describe('parseAmount', () => {
  it.each([
    ['-1.234,56', -1234.56],
    ['1,234.56', 1234.56],
    ['-12,50', -12.5],
    ['€ 10', 10],
    ['R$ 1.000,00', 1000],
    ['-5.00', -5],
  ])('%s -> %s', (raw, expected) => {
    expect(parseAmount(raw)).toBe(expected);
  });

  it.each(['', 'abc', '--'])('rejects %s', (raw) => {
    expect(parseAmount(raw)).toBeNull();
  });
});

describe('detectColumns', () => {
  it('detects Sparkasse CAMT columns and merges the payee', () => {
    const headers = ['Auftragskonto', 'Buchungstag', 'Valutadatum', 'Verwendungszweck', 'Beguenstigter/Zahlungspflichtiger', 'Betrag', 'Glaeubiger ID'];
    expect(detectColumns(headers)).toEqual({ dateColumn: 1, descColumn: 3, amountColumn: 5, payeeColumn: 4 });
  });

  it('detects N26 "Betrag (EUR)" headers', () => {
    const headers = ['Datum', 'Empfänger', 'Verwendungszweck', 'Betrag (EUR)'];
    expect(detectColumns(headers)).toMatchObject({ dateColumn: 0, descColumn: 2, amountColumn: 3 });
  });

  it('returns null when a required column is missing', () => {
    expect(detectColumns(['Foo', 'Bar'])).toBeNull();
  });

  it('rejects the legacy MT940 export', () => {
    expect(() => assertSupportedFormat(['Auftragskonto', 'BLZ', 'Betrag'])).toThrow(/MT940/);
  });
});

describe('matchCategory', () => {
  it('prefers the longest matching keyword regardless of rule order', () => {
    const rules = [
      { keyword: 'uber', category_id: 'transport' },
      { keyword: 'Uber Eats', category_id: 'food' },
    ];
    expect(matchCategory('UBER EATS 1234', rules)).toBe('food');
    expect(matchCategory('Uber trip', rules)).toBe('transport');
    expect(matchCategory('Netflix', rules)).toBeNull();
  });
});

describe('buildTransactions + removeExisting', () => {
  const mapping = { dateColumn: 0, descColumn: 1, amountColumn: 2 };

  it('counts invalid rows separately from duplicates', () => {
    const rows = [
      ['2026-05-01', 'Mercado', '-10,00'],
      ['data inválida', 'X', '-1'],
      ['2026-05-02', 'Y', 'n/a'],
    ];
    const { transactions, invalid } = buildTransactions(rows, mapping, []);
    expect(invalid).toBe(2);
    expect(transactions).toEqual([
      { date: '2026-05-01', description: 'Mercado', amount: -10, category_id: null },
    ]);
  });

  it('keeps repeated identical purchases that are not all in the database yet', () => {
    const rows = [
      ['2026-05-01', 'Café', '-2,50'],
      ['2026-05-01', 'Café', '-2,50'],
      ['2026-05-02', 'Pão', '-1,00'],
    ];
    const { transactions } = buildTransactions(rows, mapping, []);
    const existing = [{ date: '2026-05-01', description: 'Café', amount: '-2.5' }];

    const { toInsert, duplicates } = removeExisting(transactions, existing);
    expect(duplicates).toBe(1);
    expect(toInsert.map((t) => t.description)).toEqual(['Café', 'Pão']);
  });
});
