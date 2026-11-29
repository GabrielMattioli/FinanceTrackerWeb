/**
 * Pure helpers for bank-statement CSV imports (N26, Nubank, Sparkasse and similar).
 * No I/O here: everything is unit-tested in __tests__/csvImport.test.ts.
 */
import { toCents } from './money';

export interface ColumnMapping {
  dateColumn: number;
  descColumn: number;
  amountColumn: number;
  /** Optional counterparty column, merged into the description. */
  payeeColumn?: number;
}

export interface CategoryRuleLike {
  keyword: string;
  category_id: string;
}

export interface ParsedTransaction {
  date: string;
  description: string;
  amount: number;
  category_id: string | null;
}

export interface ExistingTransactionLike {
  date: string;
  description: string;
  amount: number | string;
}

const LEGACY_MT940_MESSAGE =
  'Formato MT940 legado. Por favor, exporte usando a opção "Excel (CSV-CAMT V2)" ou "V8".';

/** Decodes the file as UTF-8, falling back to Windows-1252 (Sparkasse exports). */
export function decodeCsvBytes(bytes: ArrayBuffer): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder('windows-1252').decode(bytes);
  }
}

export function detectDelimiter(text: string): ';' | ',' {
  const firstLine = text.split(/\r?\n/, 1)[0] ?? '';
  return firstLine.includes(';') ? ';' : ',';
}

/**
 * RFC 4180-style parser: handles quoted fields, escaped quotes (""), delimiters and
 * line breaks inside quotes, CRLF and a leading BOM. Fully empty rows are dropped.
 */
export function parseCsv(text: string, delimiter: string = detectDelimiter(text)): string[][] {
  const input = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  const pushCell = () => {
    row.push(cell.trim());
    cell = '';
  };
  const pushRow = () => {
    pushCell();
    if (row.some((value) => value !== '')) rows.push(row);
    row = [];
  };

  for (let i = 0; i < input.length; i++) {
    const char = input[i];

    if (inQuotes) {
      if (char === '"') {
        if (input[i + 1] === '"') {
          cell += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        cell += char;
      }
      continue;
    }

    if (char === '"') {
      inQuotes = true;
    } else if (char === delimiter) {
      pushCell();
    } else if (char === '\n') {
      pushRow();
    } else if (char !== '\r') {
      cell += char;
    }
  }

  if (cell !== '' || row.length > 0) pushRow();
  return rows;
}

export function assertSupportedFormat(headers: readonly string[]): void {
  if (headers.includes('Auftragskonto') && headers.includes('BLZ') && !headers.includes('Glaeubiger ID')) {
    throw new Error(LEGACY_MT940_MESSAGE);
  }
}

/** Returns the mapping when date, description and amount columns are all found. */
export function detectColumns(headers: readonly string[]): ColumnMapping | null {
  const find = (pattern: RegExp) => headers.findIndex((h) => pattern.test(h.trim()));

  const dateColumn = find(/data|date|datum|buchungstag/i);
  const payeeColumn = find(
    /nome|name|partner|payee|empfänger|empfaenger|beguenstigter|zahlungspflichtiger/i
  );
  let descColumn = find(/descrição|descricao|description|verwendungszweck|payment reference/i);
  if (descColumn === -1) descColumn = payeeColumn;
  const amountColumn = find(/^valor$|amount|^betrag/i);

  if (dateColumn === -1 || descColumn === -1 || amountColumn === -1) return null;

  return {
    dateColumn,
    descColumn,
    amountColumn,
    payeeColumn: payeeColumn !== -1 && payeeColumn !== descColumn ? payeeColumn : undefined,
  };
}

/** Accepts YYYY-MM-DD, DD/MM/YYYY, DD.MM.YYYY and two-digit years. Returns null if invalid. */
export function parseDate(raw: string): string | null {
  const value = raw.trim();
  let year: string;
  let month: string;
  let day: string;

  const iso = value.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  const dayFirst = value.match(/^(\d{1,2})[./](\d{1,2})[./](\d{2}|\d{4})$/);

  if (iso) {
    [, year, month, day] = iso;
  } else if (dayFirst) {
    [, day, month, year] = dayFirst;
    if (year.length === 2) year = `20${year}`;
  } else {
    return null;
  }

  const m = Number(month);
  const d = Number(day);
  const y = Number(year);
  const daysInMonth = new Date(y, m, 0).getDate();
  if (m < 1 || m > 12 || d < 1 || d > daysInMonth) return null;

  return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
}

/** Parses "1.234,56", "1,234.56", "-12,50", "R$ 10" etc. Returns null if not a number. */
export function parseAmount(raw: string): number | null {
  let value = raw.replace(/R\$|\$|€|\s/g, '');
  if (!value) return null;

  const lastComma = value.lastIndexOf(',');
  const lastDot = value.lastIndexOf('.');

  if (lastComma !== -1 && lastDot !== -1) {
    // Whichever separator comes last is the decimal one.
    value = lastComma > lastDot
      ? value.replace(/\./g, '').replace(',', '.')
      : value.replace(/,/g, '');
  } else if (lastComma !== -1) {
    value = value.replace(/\./g, '').replace(',', '.');
  }

  const amount = Number(value);
  return Number.isFinite(amount) ? amount : null;
}

function buildDescription(row: readonly string[], mapping: ColumnMapping): string {
  const desc = (row[mapping.descColumn] ?? '').trim();
  const payee = mapping.payeeColumn !== undefined ? (row[mapping.payeeColumn] ?? '').trim() : '';

  if (!payee) return desc || 'Sem descrição';
  if (!desc || payee.toLowerCase() === desc.toLowerCase()) return payee;
  return `${payee} - ${desc}`;
}

/**
 * Picks the most specific matching rule (longest keyword), so "uber eats" beats "uber"
 * regardless of the order rules come back from the database.
 */
export function matchCategory(description: string, rules: readonly CategoryRuleLike[]): string | null {
  const lower = description.toLowerCase();
  let best: CategoryRuleLike | null = null;
  for (const rule of rules) {
    const keyword = rule.keyword.trim().toLowerCase();
    if (keyword && lower.includes(keyword) && (!best || keyword.length > best.keyword.trim().length)) {
      best = rule;
    }
  }
  return best?.category_id ?? null;
}

export function buildTransactions(
  dataRows: readonly string[][],
  mapping: ColumnMapping,
  rules: readonly CategoryRuleLike[]
): { transactions: ParsedTransaction[]; invalid: number } {
  const transactions: ParsedTransaction[] = [];
  let invalid = 0;

  for (const row of dataRows) {
    const date = parseDate(row[mapping.dateColumn] ?? '');
    const amount = parseAmount(row[mapping.amountColumn] ?? '');
    if (date === null || amount === null) {
      invalid++;
      continue;
    }
    const description = buildDescription(row, mapping);
    transactions.push({ date, description, amount, category_id: matchCategory(description, rules) });
  }

  return { transactions, invalid };
}

export function transactionSignature(tx: ExistingTransactionLike): string {
  return `${tx.date}|${tx.description.trim()}|${toCents(Number(tx.amount))}`;
}

/**
 * Removes rows already in the database. Counts occurrences, so two identical
 * purchases on the same day in the file are kept if the database only has one.
 */
export function removeExisting(
  incoming: readonly ParsedTransaction[],
  existing: readonly ExistingTransactionLike[]
): { toInsert: ParsedTransaction[]; duplicates: number } {
  const counts = new Map<string, number>();
  for (const tx of existing) {
    const sig = transactionSignature(tx);
    counts.set(sig, (counts.get(sig) ?? 0) + 1);
  }

  const toInsert: ParsedTransaction[] = [];
  for (const tx of incoming) {
    const sig = transactionSignature(tx);
    const remaining = counts.get(sig) ?? 0;
    if (remaining > 0) {
      counts.set(sig, remaining - 1);
    } else {
      toInsert.push(tx);
    }
  }

  return { toInsert, duplicates: incoming.length - toInsert.length };
}

export function dateBounds(transactions: readonly ParsedTransaction[]): { min: string; max: string } | null {
  if (transactions.length === 0) return null;
  let min = transactions[0].date;
  let max = transactions[0].date;
  for (const tx of transactions) {
    if (tx.date < min) min = tx.date;
    if (tx.date > max) max = tx.date;
  }
  return { min, max };
}
