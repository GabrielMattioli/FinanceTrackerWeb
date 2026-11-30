import { keepPreviousData, useMutation, useQuery, useQueryClient, type QueryClient, type QueryKey } from '@tanstack/react-query';
import {
  bulkDelete,
  countPending,
  getHistory,
  getPending,
  setTransactionsCategory,
  toggleIgnoreInReports,
  type GetHistoryParams,
  type GetPendingParams,
  type TransactionPage,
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

export type CategoryChange = { ids: readonly string[]; categoryId: string | null };

/**
 * Categorize one or many transactions; categoryId null moves them back to Pending.
 * Categorizing is optimistic: the rows leave the Pending list (and the badge count drops)
 * immediately, and are restored if the request fails.
 */
export function setCategoryMutationOptions(qc: QueryClient) {
  return {
    mutationFn: ({ ids, categoryId }: CategoryChange) => setTransactionsCategory(ids, categoryId),
    onMutate: async ({ ids, categoryId }: CategoryChange) => {
      if (categoryId === null) return { snapshots: [] as [QueryKey, unknown][] };

      await Promise.all([
        qc.cancelQueries({ queryKey: queryKeys.transactions.pendingRoot }),
        qc.cancelQueries({ queryKey: queryKeys.transactions.pendingCount }),
      ]);
      const snapshots: [QueryKey, unknown][] = [
        ...qc.getQueriesData({ queryKey: queryKeys.transactions.pendingRoot }),
        ...qc.getQueriesData({ queryKey: queryKeys.transactions.pendingCount }),
      ];

      const moved = new Set(ids);
      qc.setQueriesData<TransactionPage>({ queryKey: queryKeys.transactions.pendingRoot }, (page) => {
        if (!page) return page;
        const content = page.content.filter((tx) => !moved.has(tx.id));
        const removed = page.content.length - content.length;
        return { ...page, content, totalElements: Math.max(0, page.totalElements - removed) };
      });
      qc.setQueryData<number>(queryKeys.transactions.pendingCount, (count) =>
        count === undefined ? count : Math.max(0, count - ids.length)
      );
      return { snapshots };
    },
    onError: (_error: unknown, _change: CategoryChange, context: { snapshots: [QueryKey, unknown][] } | undefined) => {
      for (const [key, data] of context?.snapshots ?? []) qc.setQueryData(key, data);
    },
    onSettled: () => invalidateTransactionRelatedQueries(qc),
  };
}

export function useSetTransactionsCategory() {
  const qc = useQueryClient();
  return useMutation(setCategoryMutationOptions(qc));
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
