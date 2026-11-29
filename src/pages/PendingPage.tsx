import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Search, Tag, Trash2, Wand2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { useRowSelection } from '../hooks/useRowSelection';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import { useTransactionActions } from '../hooks/useTransactionActions';
import { useSettings } from '../context/SettingsContext';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { Modal } from '../components/ui/Modal';
import { TransactionTable } from '../components/transactions/TransactionTable';
import { Pagination } from '../components/transactions/Pagination';
import { BulkActionBar } from '../components/transactions/BulkActionBar';
import { CategorySelect } from '../components/transactions/CategorySelect';
import { DeleteAction, IconAction, IgnoreToggleAction } from '../components/transactions/RowActions';
import { useCategories, useCreateCategoryRule } from '../hooks/queries/useCategoryQueries';
import {
  useApplyCategoryRule,
  useBulkCategorize,
  usePendingTransactions,
} from '../hooks/queries/useTransactionQueries';
import type { Transaction } from '../types/domain';

const PAGE_SIZE = 50;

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
  const bulkCategorizeMutation = useBulkCategorize();
  const createRuleMutation = useCreateCategoryRule();
  const applyRuleMutation = useApplyCategoryRule();

  useEffect(() => {
    if (isError) toast.error('Erro ao carregar transações pendentes.');
  }, [isError]);

  const transactions = useMemo(() => pendingPage?.content ?? [], [pendingPage]);
  const totalElements = pendingPage?.totalElements ?? 0;
  const totalPages = pendingPage?.totalPages ?? 0;

  const selection = useRowSelection(transactions);
  const { selected, clearSelection } = selection;
  const actions = useTransactionActions({ onDeleted: clearSelection });

  const busy = bulkCategorizeMutation.isPending || actions.isDeleting;
  const savingRule = createRuleMutation.isPending || applyRuleMutation.isPending;

  const changePage = (next: number) => {
    setPage(next);
    clearSelection();
  };

  const handleBulkApply = async () => {
    if (!bulkCategory || selected.size === 0) return;
    const ids = Array.from(selected);
    try {
      await bulkCategorizeMutation.mutateAsync({ ids, categoryId: bulkCategory });
      toast.success(`${ids.length} transações categorizadas!`);
      clearSelection();
      setBulkCategory('');
    } catch {
      toast.error('Erro ao categorizar.');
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
      await createRuleMutation.mutateAsync({ keyword, categoryId: ruleCategoryId });
      const applied = await applyRuleMutation.mutateAsync({ keyword, categoryId: ruleCategoryId });
      const count = applied?.length ?? 0;
      toast.success(
        count > 0 ? `Regra criada e aplicada em ${count} transações pendentes!` : 'Regra criada com sucesso!'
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
          {bulkCategorizeMutation.isPending ? <span className="spinner" /> : <Tag size={13} />}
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
        transactions={transactions}
        loading={loading}
        baseCurrency={baseCurrency}
        selection={selection}
        actionsHeader="Categorizar"
        actionsWidth={270}
        empty={
          isSearching ? (
            <>
              <div className="empty-icon">🔍</div>
              <p>Nenhuma pendente encontrada para “{debouncedSearch.trim()}”.</p>
            </>
          ) : (
            <>
              <div className="empty-icon">🎉</div>
              <p>Nenhuma transação pendente!</p>
              <span>Importe um extrato CSV para trazer novas transações.</span>
            </>
          )
        }
        renderActions={(tx) => (
          <>
            <CategorySelect
              categories={categories}
              value=""
              onChange={(categoryId) => void actions.categorize(tx.id, categoryId)}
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
        )}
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
