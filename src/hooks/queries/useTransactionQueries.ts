import { keepPreviousData, useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import {
  bulkDelete,
  countPending,
  getHistory,
  getPending,
  setTransactionsCategory,
  toggleIgnoreInReports,
  type GetHistoryParams,
  type GetPendingParams,
} from '../../api/transactions';
import { queryKeys } from '../../lib/queryKeys';

export function invalidateTransactionRelatedQueries(qc: QueryClient): Promise<void> {
  return Promise.all([
    qc.invalidateQueries({ queryKey: queryKeys.transactions.all }),
    qc.invalidateQueries({ queryKey: queryKeys.dashboard.all }),
  ]).then(() => undefined);
}

export function usePendingTransactions(params: GetPendingParams = { page: 0, size: 50 }) {
  return useQuery({
    queryKey: queryKeys.transactions.pending(params),
    queryFn: () => getPending(params),
    placeholderData: keepPreviousData,
  });
}

export function usePendingCount() {
  return useQuery({
    queryKey: queryKeys.transactions.pendingCount,
    queryFn: countPending,
  });
}

export function useHistoryTransactions(params: GetHistoryParams) {
  return useQuery({
    queryKey: queryKeys.transactions.history(params),
    queryFn: () => getHistory(params),
    placeholderData: keepPreviousData,
  });
}

/** Categorize one or many transactions; categoryId null moves them back to Pending. */
export function useSetTransactionsCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ ids, categoryId }: { ids: readonly string[]; categoryId: string | null }) =>
      setTransactionsCategory(ids, categoryId),
    onSuccess: () => invalidateTransactionRelatedQueries(qc),
  });
}

export function useBulkDeleteTransactions() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (ids: readonly string[]) => bulkDelete(ids),
    onSuccess: () => invalidateTransactionRelatedQueries(qc),
  });
}

export function useToggleIgnoreTransaction() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ignore }: { id: string; ignore: boolean }) => toggleIgnoreInReports(id, ignore),
    onSuccess: () => invalidateTransactionRelatedQueries(qc),
  });
}
