import { supabase } from '../supabaseClient';
import { escapeLikePattern } from '../utils/sql';
import { monthRange } from '../utils/date';
import type { Transaction } from '../types/domain';

export type TransactionTypeFilter = 'all' | 'income' | 'expense';
export type TransactionIgnoredFilter = 'all' | 'active' | 'ignored';
export type TransactionSortBy = 'date' | 'amount';
export type SortDirection = 'asc' | 'desc';

export interface GetPendingParams {
  page?: number;
  size?: number;
  search?: string;
}

export interface GetHistoryParams {
  month?: number;
  year?: number;
  categoryId?: string;
  search?: string;
  type?: TransactionTypeFilter;
  ignoredFilter?: TransactionIgnoredFilter;
  sortBy?: TransactionSortBy;
  sortOrder?: SortDirection;
  page?: number;
  size?: number;
}

export interface TransactionPage {
  content: Transaction[];
  totalElements: number;
  totalPages: number;
}

const DEFAULT_PAGE_SIZE = 100;

const createTransactionQuery = (sortBy: TransactionSortBy = 'date', sortOrder: SortDirection = 'desc') =>
  supabase
    .from('transactions')
    .select('*, categories(id, name, color)', { count: 'exact' })
    .order(sortBy, { ascending: sortOrder === 'asc' })
    .order('id', { ascending: false });

type TransactionQuery = ReturnType<typeof createTransactionQuery>;

const withSearch = (query: TransactionQuery, search?: string) => {
  const term = search?.trim();
  return term ? query.ilike('description', `%${escapeLikePattern(term)}%`) : query;
};

async function fetchPage(query: TransactionQuery, page = 0, size = DEFAULT_PAGE_SIZE): Promise<TransactionPage> {
  const { data, error, count } = await query.range(page * size, (page + 1) * size - 1);
  if (error) throw error;

  const totalElements = count ?? 0;
  return {
    content: data.map((tx): Transaction => ({ ...tx, category: tx.categories })),
    totalElements,
    totalPages: Math.ceil(totalElements / size),
  };
}

export const getPending = (params: GetPendingParams = {}) =>
  fetchPage(withSearch(createTransactionQuery().is('category_id', null), params.search), params.page, params.size);

/** Number of uncategorized transactions, without downloading any rows. */
export const countPending = async (): Promise<number> => {
  const { count, error } = await supabase
    .from('transactions')
    .select('id', { count: 'exact', head: true })
    .is('category_id', null);
  if (error) throw error;
  return count ?? 0;
};

export const getHistory = (params: GetHistoryParams = {}) => {
  let query = createTransactionQuery(params.sortBy, params.sortOrder).not('category_id', 'is', null);

  if (params.year) {
    const range = params.month
      ? monthRange(params.year, params.month)
      : { start: `${params.year}-01-01`, end: `${params.year}-12-31` };
    query = query.gte('date', range.start).lte('date', range.end);
  }
  if (params.categoryId) {
    query = query.eq('category_id', params.categoryId);
  }
  if (params.type === 'income') {
    query = query.gte('amount', 0);
  } else if (params.type === 'expense') {
    query = query.lt('amount', 0);
  }
  if (params.ignoredFilter === 'ignored') {
    query = query.eq('ignore_in_reports', true);
  } else if (params.ignoredFilter === 'active') {
    query = query.or('ignore_in_reports.is.null,ignore_in_reports.eq.false');
  }

  return fetchPage(withSearch(query, params.search), params.page, params.size);
};

/** Sets (or, with null, clears) the category of one or more transactions. */
export const setTransactionsCategory = async (ids: readonly string[], categoryId: string | null): Promise<void> => {
  const { error } = await supabase.from('transactions').update({ category_id: categoryId }).in('id', [...ids]);
  if (error) throw error;
};

export const bulkDelete = async (transactionIds: readonly string[]): Promise<void> => {
  const { error } = await supabase.from('transactions').delete().in('id', [...transactionIds]);
  if (error) throw error;
};

export const toggleIgnoreInReports = async (id: string, ignore: boolean): Promise<void> => {
  const { error } = await supabase.from('transactions').update({ ignore_in_reports: ignore }).eq('id', id);
  if (error) throw error;
};
