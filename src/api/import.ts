import type { PostgrestError } from '@supabase/supabase-js';
import { supabase } from '../supabaseClient';
import { fetchAllPages } from './common';
import {
  assertSupportedFormat,
  buildTransactions,
  dateBounds,
  decodeCsvBytes,
  detectColumns,
  parseCsv,
  removeExisting,
  type CategoryRuleLike,
  type ColumnMapping,
  type ExistingTransactionLike,
} from '../utils/csvImport';

const INSERT_BATCH_SIZE = 500;

export type ImportCsvResult =
  | { kind: 'needs-mapping'; headers: string[]; previewRows: string[][] }
  | { kind: 'done'; imported: number; duplicates: number; invalid: number };

async function fetchRules(): Promise<CategoryRuleLike[]> {
  const { data, error } = await supabase.from('category_rules').select('keyword, category_id');
  if (error) throw error;
  return (data ?? []).flatMap((r) => (r.category_id ? [{ keyword: r.keyword, category_id: r.category_id }] : []));
}

function fetchExistingInRange(min: string, max: string): Promise<ExistingTransactionLike[]> {
  // Paged: a plain select is capped at 1,000 rows by PostgREST, which used to let
  // duplicates slip through on accounts with many transactions in the period.
  return fetchAllPages<ExistingTransactionLike>(
    (from, to) =>
      supabase
        .from('transactions')
        .select('date, description, amount')
        .gte('date', min)
        .lte('date', max)
        .order('id', { ascending: true })
        .range(from, to) as unknown as PromiseLike<{
        data: ExistingTransactionLike[] | null;
        error: PostgrestError | null;
      }>
  );
}

export async function importCsv(file: File, manualMapping?: ColumnMapping): Promise<ImportCsvResult> {
  const text = decodeCsvBytes(await file.arrayBuffer());
  const [headers = [], ...dataRows] = parseCsv(text);

  assertSupportedFormat(headers);

  const mapping = manualMapping ?? detectColumns(headers);
  if (!mapping) {
    return { kind: 'needs-mapping', headers, previewRows: dataRows.slice(0, 3) };
  }

  const rules = await fetchRules();
  const { transactions, invalid } = buildTransactions(dataRows, mapping, rules);

  const bounds = dateBounds(transactions);
  if (!bounds) {
    return { kind: 'done', imported: 0, duplicates: 0, invalid };
  }

  const existing = await fetchExistingInRange(bounds.min, bounds.max);
  const { toInsert, duplicates } = removeExisting(transactions, existing);

  for (let i = 0; i < toInsert.length; i += INSERT_BATCH_SIZE) {
    const { error } = await supabase.from('transactions').insert(toInsert.slice(i, i + INSERT_BATCH_SIZE));
    if (error) throw error;
  }

  return { kind: 'done', imported: toInsert.length, duplicates, invalid };
}
