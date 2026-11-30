import { MutationObserver, QueryClient } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { TransactionPage } from '../../../api/transactions';
import { queryKeys } from '../../../lib/queryKeys';
import type { Transaction } from '../../../types/domain';

const apiMock = vi.hoisted(() => ({ setTransactionsCategory: vi.fn() }));
vi.mock('../../../api/transactions', () => apiMock);

const { setCategoryMutationOptions } = await import('../useTransactionQueries');

const tx = (id: string): Transaction => ({
  id,
  date: '2026-11-01',
  description: `Tx ${id}`,
  amount: -10,
  category_id: null,
  account_id: null,
  ignore_in_reports: false,
  user_id: 'u1',
  created_at: '2026-11-01T00:00:00Z',
  category: null,
});

const pendingKey = queryKeys.transactions.pending({ page: 0, size: 50 });

function seed(qc: QueryClient) {
  qc.setQueryData<TransactionPage>(pendingKey, { content: [tx('a'), tx('b'), tx('c')], totalElements: 3, totalPages: 1 });
  qc.setQueryData<number>(queryKeys.transactions.pendingCount, 3);
}

const pendingIds = (qc: QueryClient) => qc.getQueryData<TransactionPage>(pendingKey)?.content.map((t) => t.id);

describe('setCategoryMutationOptions (optimistic categorize)', () => {
  let qc: QueryClient;

  beforeEach(() => {
    qc = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
    apiMock.setTransactionsCategory.mockReset();
  });

  it('removes categorized rows and lowers the count before the request finishes', async () => {
    seed(qc);
    let finish!: () => void;
    apiMock.setTransactionsCategory.mockReturnValue(new Promise<void>((resolve) => (finish = resolve)));

    const observer = new MutationObserver(qc, setCategoryMutationOptions(qc));
    const done = observer.mutate({ ids: ['a', 'c'], categoryId: 'cat-1' });
    await vi.waitFor(() => expect(apiMock.setTransactionsCategory).toHaveBeenCalled());

    expect(pendingIds(qc)).toEqual(['b']);
    expect(qc.getQueryData<TransactionPage>(pendingKey)?.totalElements).toBe(1);
    expect(qc.getQueryData<number>(queryKeys.transactions.pendingCount)).toBe(1);

    finish();
    await done;
  });

  it('restores the rows and the count when the request fails', async () => {
    seed(qc);
    apiMock.setTransactionsCategory.mockRejectedValue(new Error('network'));

    const observer = new MutationObserver(qc, setCategoryMutationOptions(qc));
    await expect(observer.mutate({ ids: ['b'], categoryId: 'cat-1' })).rejects.toThrow('network');

    expect(pendingIds(qc)).toEqual(['a', 'b', 'c']);
    expect(qc.getQueryData<number>(queryKeys.transactions.pendingCount)).toBe(3);
  });

  it('does not touch the Pending cache when moving rows back to Pending', async () => {
    seed(qc);
    apiMock.setTransactionsCategory.mockResolvedValue(undefined);

    const observer = new MutationObserver(qc, setCategoryMutationOptions(qc));
    await observer.mutate({ ids: ['x'], categoryId: null });

    expect(pendingIds(qc)).toEqual(['a', 'b', 'c']);
  });
});
