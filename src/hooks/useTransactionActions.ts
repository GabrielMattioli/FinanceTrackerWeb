import { useState } from 'react';
import toast from 'react-hot-toast';
import {
  useBulkDeleteTransactions,
  useSetTransactionsCategory,
  useToggleIgnoreTransaction,
} from './queries/useTransactionQueries';
import type { ConfirmDialogProps } from '../components/ui/ConfirmDialog';
import type { Transaction } from '../types/domain';

const errorMessage = (err: unknown, fallback: string) =>
  err instanceof Error && err.message ? err.message : fallback;

interface UseTransactionActionsOptions {
  /** Called after a confirmed delete succeeds (e.g. to clear the row selection). */
  onDeleted?: () => void;
}

/**
 * Row actions shared by the Pending and History pages: categorize, toggle
 * "ignore in reports" and delete (single or bulk) behind a confirmation dialog.
 */
export function useTransactionActions({ onDeleted }: UseTransactionActionsOptions = {}) {
  const categoryMutation = useSetTransactionsCategory();
  const toggleIgnoreMutation = useToggleIgnoreTransaction();
  const deleteMutation = useBulkDeleteTransactions();
  const [idsToDelete, setIdsToDelete] = useState<string[] | null>(null);

  /** Returns true when the transaction was categorized. */
  const categorize = async (id: string, categoryId: string): Promise<boolean> => {
    if (!categoryId) return false;
    try {
      await categoryMutation.mutateAsync({ ids: [id], categoryId });
      return true;
    } catch (err: unknown) {
      toast.error(errorMessage(err, 'Erro ao categorizar.'));
      return false;
    }
  };

  /** Returns true when the whole batch was categorized. */
  const categorizeMany = async (ids: readonly string[], categoryId: string): Promise<boolean> => {
    if (!categoryId || ids.length === 0) return false;
    try {
      await categoryMutation.mutateAsync({ ids, categoryId });
      toast.success(`${ids.length} transações categorizadas!`);
      return true;
    } catch (err: unknown) {
      toast.error(errorMessage(err, 'Erro ao categorizar.'));
      return false;
    }
  };

  const moveToPending = async (id: string) => {
    try {
      await categoryMutation.mutateAsync({ ids: [id], categoryId: null });
      toast.success('Transação movida para Pendentes.');
    } catch (err: unknown) {
      toast.error(errorMessage(err, 'Erro ao mover para Pendentes.'));
    }
  };

  const toggleIgnore = async (tx: Transaction) => {
    const ignore = tx.ignore_in_reports !== true;
    try {
      await toggleIgnoreMutation.mutateAsync({ id: tx.id, ignore });
      toast.success(ignore ? 'Transação ignorada em relatórios.' : 'Transação incluída em relatórios.');
    } catch (err: unknown) {
      toast.error(`Erro ao atualizar status: ${errorMessage(err, 'Erro desconhecido')}`);
    }
  };

  const requestDelete = (ids: string | readonly string[]) => {
    const list = typeof ids === 'string' ? [ids] : [...ids];
    if (list.length > 0) setIdsToDelete(list);
  };

  const confirmDelete = async () => {
    if (!idsToDelete) return;
    const count = idsToDelete.length;
    try {
      await deleteMutation.mutateAsync(idsToDelete);
      toast.success(count === 1 ? 'Transação excluída.' : `${count} transações excluídas!`);
      setIdsToDelete(null);
      onDeleted?.();
    } catch (err: unknown) {
      toast.error(errorMessage(err, 'Erro ao excluir.'));
    }
  };

  const count = idsToDelete?.length ?? 0;
  const deleteDialog: ConfirmDialogProps = {
    isOpen: idsToDelete !== null,
    title: count > 1 ? 'Excluir transações selecionadas?' : 'Excluir transação?',
    message:
      count > 1
        ? `Tem certeza que deseja excluir as ${count} transações selecionadas? Esta ação não pode ser desfeita.`
        : 'Tem certeza que deseja excluir esta transação? Esta ação não pode ser desfeita.',
    confirmLabel: 'Excluir',
    loading: deleteMutation.isPending,
    onConfirm: () => void confirmDelete(),
    onCancel: () => setIdsToDelete(null),
  };

  return {
    categorize,
    categorizeMany,
    moveToPending,
    toggleIgnore,
    requestDelete,
    deleteDialog,
    isCategorizing: categoryMutation.isPending,
    isDeleting: deleteMutation.isPending,
  };
}
