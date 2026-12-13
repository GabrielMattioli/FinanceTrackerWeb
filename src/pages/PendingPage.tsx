import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Check, Search, SearchX, Tag, Trash2, Wand2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { useRowSelection } from '../hooks/useRowSelection';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import { useTransactionActions } from '../hooks/useTransactionActions';
import { useSettings } from '../hooks/useSettings';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { Modal } from '../components/ui/Modal';
import { EmptyState } from '../components/ui/EmptyState';
import { TransactionTable } from '../components/transactions/TransactionTable';
import { AllCaughtUp } from '../components/transactions/AllCaughtUp';
import { Pagination } from '../components/transactions/Pagination';
import { BulkActionBar } from '../components/transactions/BulkActionBar';
import { CategorySelect } from '../components/transactions/CategorySelect';
import { DeleteAction, IconAction, IgnoreToggleAction } from '../components/transactions/RowActions';
import { useCategories, useSaveCategoryRule } from '../hooks/queries/useCategoryQueries';
import { usePendingCount, usePendingTransactions } from '../hooks/queries/useTransactionQueries';
import type { Transaction } from '../types/domain';

const PAGE_SIZE = 50;

/** A row on its way out after being categorized (see `leaving` in PendingPage). */
interface LeavingRow {
  tx: Transaction;
  /** Where it sat in the list, so it leaves from its own place. */
  index: number;
  categoryId: string;
}

function suggestKeyword(description: string): string {
  const firstSegment = description.split(' - ')[0]?.trim() || description.trim();
  return firstSegment.slice(0, 40);
}

export default function PendingPage() {
  const { baseCurrency } = useSettings();
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search, 300);
  const [page, setPage] = useState(0);
  const [bulkCategory, setBulkCategory] = useState('');
  const [ruleModalTx, setRuleModalTx] = useState<Transaction | null>(null);
  const [ruleKeyword, setRuleKeyword] = useState('');
  const [ruleCategoryId, setRuleCategoryId] = useState('');

  const queryParams = useMemo(
    () => ({ page, size: PAGE_SIZE, search: debouncedSearch.trim() || undefined }),
    [page, debouncedSearch]
  );

  const { data: pendingPage, isPending: loading, isError } = usePendingTransactions(queryParams);
  const { data: categories = [] } = useCategories();
  const saveRuleMutation = useSaveCategoryRule();

  useEffect(() => {
    if (isError) toast.error('Erro ao carregar transações pendentes.');
  }, [isError]);

  const transactions = useMemo(() => pendingPage?.content ?? [], [pendingPage]);
  const totalElements = pendingPage?.totalElements ?? 0;
  const totalPages = pendingPage?.totalPages ?? 0;

  const selection = useRowSelection(transactions);
  const { selected, clearSelection } = selection;
  const actions = useTransactionActions({ onDeleted: clearSelection });

  const busy = actions.isCategorizing || actions.isDeleting;
  const savingRule = saveRuleMutation.isPending;

  // Categorizing is optimistic, so a row leaves the cached list at once. Keep a copy here
  // until its exit animation ends, at the place it had, so it can be seen going.
  const [leaving, setLeaving] = useState<ReadonlyMap<string, LeavingRow>>(new Map());
  const leavingIds = useMemo(() => new Set(leaving.keys()), [leaving]);
  const displayed = useMemo(() => {
    const list = [...transactions];
    const missing = [...leaving.values()]
      .filter(({ tx }) => !list.some((t) => t.id === tx.id))
      .sort((a, b) => a.index - b.index);
    for (const { tx, index } of missing) list.splice(Math.min(index, list.length), 0, tx);
    return list;
  }, [transactions, leaving]);

  const markLeaving = (ids: readonly string[], categoryId: string) => {
    setLeaving((current) => {
      const next = new Map(current);
      for (const id of ids) {
        const index = transactions.findIndex((t) => t.id === id);
        if (index >= 0) next.set(id, { tx: transactions[index], index, categoryId });
      }
      return next;
    });
  };

  const dropLeaving = (ids: readonly string[]) => {
    setLeaving((current) => {
      if (!ids.some((id) => current.has(id))) return current;
      const next = new Map(current);
      for (const id of ids) next.delete(id);
      return next;
    });
  };

  const handleCategorize = async (tx: Transaction, categoryId: string) => {
    if (!categoryId) return;
    markLeaving([tx.id], categoryId);
    // On failure the row is restored to the list: stop animating it away.
    if (!(await actions.categorize(tx.id, categoryId))) dropLeaving([tx.id]);
  };

  // "Tudo em dia!" is celebrated when the pending count drops to zero while you're here,
  // not when you open the page with nothing pending.
  const { data: pendingCount } = usePendingCount();
  const [seenCount, setSeenCount] = useState(pendingCount);
  const [celebrate, setCelebrate] = useState(false);
  if (pendingCount !== seenCount) {
    setSeenCount(pendingCount);
    if (pendingCount === 0 && (seenCount ?? 0) > 0) setCelebrate(true);
    else if ((pendingCount ?? 0) > 0) setCelebrate(false);
  }

  const categoryById = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);

  const changePage = (next: number) => {
    setPage(next);
    clearSelection();
  };

  const handleBulkApply = async () => {
    const ids = Array.from(selected);
    markLeaving(ids, bulkCategory);
    if (await actions.categorizeMany(ids, bulkCategory)) {
      clearSelection();
      setBulkCategory('');
    } else {
      dropLeaving(ids);
    }
  };

  const openQuickRule = (tx: Transaction) => {
    setRuleModalTx(tx);
    setRuleKeyword(suggestKeyword(tx.description));
    setRuleCategoryId('');
  };

  const handleCreateQuickRule = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const keyword = ruleKeyword.trim();
    if (!keyword || !ruleCategoryId) return;
    try {
      const { appliedCount } = await saveRuleMutation.mutateAsync({ keyword, categoryId: ruleCategoryId });
      toast.success(
        appliedCount > 0
          ? `Regra salva e aplicada em ${appliedCount} transações pendentes!`
          : 'Regra salva com sucesso!'
      );
      setRuleModalTx(null);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Erro ao criar regra.');
    }
  };

  const isSearching = debouncedSearch.trim() !== '';

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Transações Pendentes</h2>
          <p>{totalElements} transações aguardando categorização</p>
        </div>
      </div>

      <div className="filter-bar">
        <div className="search-bar" style={{ flex: 1, maxWidth: 420 }}>
          <Search size={15} className="search-icon" aria-hidden="true" />
          <input
            className="input"
            placeholder="Buscar pendentes por descrição..."
            aria-label="Buscar transações pendentes"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              changePage(0);
            }}
          />
        </div>
      </div>

      <BulkActionBar count={selected.size} onCancel={clearSelection}>
        <CategorySelect
          categories={categories}
          value={bulkCategory}
          onChange={setBulkCategory}
          placeholder="Escolher categoria..."
          ariaLabel="Categoria para aplicar em lote"
        />
        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={() => void handleBulkApply()}
          disabled={!bulkCategory || busy}
        >
          {actions.isCategorizing ? <span className="spinner" /> : <Tag size={13} />}
          Aplicar
        </button>
        <button
          type="button"
          className="btn btn-danger btn-sm"
          onClick={() => actions.requestDelete(Array.from(selected))}
          disabled={busy}
        >
          <Trash2 size={13} />
          Excluir Selecionadas
        </button>
      </BulkActionBar>

      <TransactionTable
        transactions={displayed}
        loading={loading}
        baseCurrency={baseCurrency}
        selection={selection}
        actionsHeader="Categorizar"
        actionsWidth={270}
        leavingIds={leavingIds}
        onRowLeft={(id) => dropLeaving([id])}
        empty={
          isSearching ? (
            <EmptyState icon={SearchX} title={`Nenhuma pendente encontrada para “${debouncedSearch.trim()}”.`} />
          ) : (
            <AllCaughtUp celebrate={celebrate} />
          )
        }
        renderActions={(tx) => {
          const gone = leaving.get(tx.id);
          if (gone) {
            const category = categoryById.get(gone.categoryId);
            return (
              <span
                className="leaving-category"
                style={
                  category?.color
                    ? { color: category.color, background: `color-mix(in srgb, ${category.color} 16%, transparent)` }
                    : undefined
                }
              >
                <Check size={13} strokeWidth={3} aria-hidden="true" />
                {category?.name ?? 'Categorizada'}
              </span>
            );
          }
          return (
          <>
            <CategorySelect
              categories={categories}
              value=""
              onChange={(categoryId) => void handleCategorize(tx, categoryId)}
              placeholder="— categorizar —"
              ariaLabel={`Categorizar ${tx.description}`}
            />
            <IconAction
              label={`Criar regra para ${tx.description}`}
              title="Criar regra automática a partir desta transação"
              onClick={() => openQuickRule(tx)}
            >
              <Wand2 size={13} />
            </IconAction>
            <IgnoreToggleAction tx={tx} onToggle={(t) => void actions.toggleIgnore(t)} />
            <DeleteAction tx={tx} onDelete={actions.requestDelete} />
          </>
          );
        }}
      />

      <Pagination page={page} totalPages={totalPages} onPageChange={changePage} />

      <Modal
        isOpen={ruleModalTx !== null}
        title="Criar Regra Automática"
        onClose={() => setRuleModalTx(null)}
        maxWidth={460}
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setRuleModalTx(null)} disabled={savingRule}>
              Cancelar
            </button>
            <button
              type="submit"
              form="quick-rule-form"
              className="btn btn-primary"
              disabled={!ruleKeyword.trim() || !ruleCategoryId || savingRule}
            >
              {savingRule ? <span className="spinner" /> : <Wand2 size={14} />}
              Criar e Aplicar
            </button>
          </>
        }
      >
        <form id="quick-rule-form" onSubmit={(e) => void handleCreateQuickRule(e)}>
          <div className="form-group">
            <label className="label" htmlFor="quick-rule-keyword">
              Palavra-chave na descrição
            </label>
            <input
              id="quick-rule-keyword"
              className="input"
              value={ruleKeyword}
              onChange={(e) => setRuleKeyword(e.target.value)}
              maxLength={100}
              required
              autoFocus
            />
            <p className="form-hint">
              Todas as transações pendentes contendo esse texto serão categorizadas automaticamente.
            </p>
          </div>
          <div className="form-group">
            <label className="label" htmlFor="quick-rule-category">
              Categoria Destino
            </label>
            <CategorySelect
              id="quick-rule-category"
              categories={categories}
              value={ruleCategoryId}
              onChange={setRuleCategoryId}
              placeholder="-- Selecione uma categoria --"
              required
            />
          </div>
        </form>
      </Modal>

      <ConfirmDialog {...actions.deleteDialog} />
    </div>
  );
}
