import { useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { RotateCcw, Search, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { MonthBar, YearSelector } from '../components/MonthYearSelector';
import { useRowSelection } from '../hooks/useRowSelection';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import { useTransactionActions } from '../hooks/useTransactionActions';
import { useSettings } from '../context/SettingsContext';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { TransactionTable } from '../components/transactions/TransactionTable';
import { Pagination } from '../components/transactions/Pagination';
import { BulkActionBar } from '../components/transactions/BulkActionBar';
import { CategorySelect } from '../components/transactions/CategorySelect';
import { DeleteAction, IconAction, IgnoreToggleAction } from '../components/transactions/RowActions';
import { useCategories } from '../hooks/queries/useCategoryQueries';
import { useHistoryTransactions, useUncategorizeTransaction } from '../hooks/queries/useTransactionQueries';
import type {
  GetHistoryParams,
  SortDirection,
  TransactionIgnoredFilter,
  TransactionSortBy,
  TransactionTypeFilter,
} from '../api/transactions';

const PAGE_SIZE = 50;

interface HistoryFilters {
  year: number;
  /** null = all months of the year */
  month: number | null;
  categoryId: string;
  type: TransactionTypeFilter;
  status: TransactionIgnoredFilter;
  sortBy: TransactionSortBy;
  sortOrder: SortDirection;
  search: string;
  page: number;
}

function oneOf<T extends string>(value: string | null, allowed: readonly T[], fallback: T): T {
  return allowed.includes(value as T) ? (value as T) : fallback;
}

function parseIntOr(value: string | null, fallback: number): number {
  const parsed = value === null ? Number.NaN : Number.parseInt(value, 10);
  return Number.isNaN(parsed) ? fallback : parsed;
}

/** The URL is the single source of truth, so links and the back button keep every filter. */
function parseFilters(params: URLSearchParams, now: Date): HistoryFilters {
  const rawMonth = params.get('month');
  const month =
    rawMonth === 'all' || rawMonth === ''
      ? null
      : Math.min(12, Math.max(1, parseIntOr(rawMonth, now.getMonth() + 1)));

  return {
    year: parseIntOr(params.get('year'), now.getFullYear()),
    month,
    categoryId: params.get('categoryId') ?? '',
    type: oneOf(params.get('type'), ['all', 'income', 'expense'] as const, 'all'),
    status: oneOf(params.get('status'), ['all', 'active', 'ignored'] as const, 'all'),
    sortBy: oneOf(params.get('sort'), ['date', 'amount'] as const, 'date'),
    sortOrder: oneOf(params.get('order'), ['asc', 'desc'] as const, 'desc'),
    search: params.get('q') ?? '',
    page: Math.max(0, parseIntOr(params.get('page'), 0)),
  };
}

function serializeFilters(f: HistoryFilters): URLSearchParams {
  const params = new URLSearchParams({ year: String(f.year), month: f.month === null ? 'all' : String(f.month) });
  if (f.categoryId) params.set('categoryId', f.categoryId);
  if (f.type !== 'all') params.set('type', f.type);
  if (f.status !== 'all') params.set('status', f.status);
  if (f.sortBy !== 'date') params.set('sort', f.sortBy);
  if (f.sortOrder !== 'desc') params.set('order', f.sortOrder);
  if (f.search) params.set('q', f.search);
  if (f.page > 0) params.set('page', String(f.page));
  return params;
}

export default function HistoryPage() {
  const { baseCurrency } = useSettings();
  const [searchParams, setSearchParams] = useSearchParams();
  const filters = useMemo(() => parseFilters(searchParams, new Date()), [searchParams]);
  const debouncedSearch = useDebouncedValue(filters.search.trim(), 300);

  const queryParams = useMemo<GetHistoryParams>(
    () => ({
      page: filters.page,
      size: PAGE_SIZE,
      year: filters.year,
      month: filters.month ?? undefined,
      categoryId: filters.categoryId || undefined,
      search: debouncedSearch || undefined,
      type: filters.type,
      ignoredFilter: filters.status,
      sortBy: filters.sortBy,
      sortOrder: filters.sortOrder,
    }),
    [filters, debouncedSearch]
  );

  const { data: historyPage, isPending: loading, isError } = useHistoryTransactions(queryParams);
  const { data: categories = [] } = useCategories();
  const uncategorizeMutation = useUncategorizeTransaction();

  useEffect(() => {
    if (isError) toast.error('Erro ao carregar histórico.');
  }, [isError]);

  const transactions = useMemo(() => historyPage?.content ?? [], [historyPage]);
  const selection = useRowSelection(transactions);
  const { selected, clearSelection } = selection;
  const actions = useTransactionActions({ onDeleted: clearSelection });

  /** Any filter change goes back to the first page and clears the selection. */
  const updateFilters = (patch: Partial<HistoryFilters>) => {
    setSearchParams(serializeFilters({ ...filters, page: 0, ...patch }), { replace: true });
    clearSelection();
  };

  const toggleSort = (column: TransactionSortBy) => {
    updateFilters(
      filters.sortBy === column
        ? { sortOrder: filters.sortOrder === 'desc' ? 'asc' : 'desc' }
        : { sortBy: column, sortOrder: 'desc' }
    );
  };

  const handleUncategorize = async (id: string) => {
    try {
      await uncategorizeMutation.mutateAsync(id);
      toast.success('Transação movida para Pendentes.');
    } catch {
      toast.error('Erro ao descategorizar.');
    }
  };

  const periodLabel = filters.month === null ? `em ${filters.year}` : 'no mês selecionado';

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Histórico de Transações</h2>
          <p>{historyPage?.totalElements ?? 0} transações localizadas</p>
        </div>
        <YearSelector year={filters.year} onYearChange={(year) => updateFilters({ year })} />
      </div>

      <div style={{ marginBottom: 24 }}>
        <MonthBar
          year={filters.year}
          month={filters.month ?? ''}
          onMonthChange={(m) => updateFilters({ month: m === '' ? null : Number(m) })}
          allowAllMonths
          categorizedOnly
        />
      </div>

      <div className="filter-bar">
        <CategorySelect
          categories={categories}
          value={filters.categoryId}
          onChange={(categoryId) => updateFilters({ categoryId })}
          placeholder="Todas as categorias"
          ariaLabel="Filtrar por categoria"
          style={{ width: 180 }}
        />

        <select
          className="select"
          style={{ width: 145 }}
          aria-label="Filtrar por tipo"
          value={filters.type}
          onChange={(e) => updateFilters({ type: e.target.value as TransactionTypeFilter })}
        >
          <option value="all">Todos os tipos</option>
          <option value="income">Entradas</option>
          <option value="expense">Saídas</option>
        </select>

        <select
          className="select"
          style={{ width: 165 }}
          aria-label="Filtrar status em relatórios"
          value={filters.status}
          onChange={(e) => updateFilters({ status: e.target.value as TransactionIgnoredFilter })}
        >
          <option value="all">Todos os status</option>
          <option value="active">Nos relatórios</option>
          <option value="ignored">Ignoradas</option>
        </select>

        <div className="search-bar" style={{ flex: 1, minWidth: 200, maxWidth: 320 }}>
          <Search size={15} className="search-icon" aria-hidden="true" />
          <input
            className="input"
            placeholder={`Buscar por descrição ${periodLabel}...`}
            aria-label="Buscar transações por descrição"
            value={filters.search}
            onChange={(e) => updateFilters({ search: e.target.value })}
          />
        </div>
      </div>

      <BulkActionBar count={selected.size} onCancel={clearSelection}>
        <button
          type="button"
          className="btn btn-danger btn-sm"
          onClick={() => actions.requestDelete(Array.from(selected))}
          disabled={actions.isDeleting}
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
        sort={{ by: filters.sortBy, order: filters.sortOrder, onToggle: toggleSort }}
        empty={
          <>
            <div className="empty-icon">📂</div>
            <p>Nenhuma transação encontrada para os filtros selecionados.</p>
          </>
        }
        renderCategory={(tx) => (
          <CategorySelect
            categories={categories}
            value={tx.category?.id ?? ''}
            onChange={(categoryId) => void actions.categorize(tx.id, categoryId)}
            placeholder="Sem categoria"
            placeholderDisabled
            ariaLabel={`Categoria de ${tx.description}`}
            className="select select-compact"
          />
        )}
        renderActions={(tx) => (
          <>
            <IgnoreToggleAction tx={tx} onToggle={(t) => void actions.toggleIgnore(t)} />
            <IconAction label={`Mover ${tx.description} para Pendentes`} title="Mover para Pendentes" onClick={() => void handleUncategorize(tx.id)}>
              <RotateCcw size={13} />
            </IconAction>
            <DeleteAction tx={tx} onDelete={actions.requestDelete} />
          </>
        )}
      />

      <Pagination
        page={filters.page}
        totalPages={historyPage?.totalPages ?? 0}
        onPageChange={(page) => {
          setSearchParams(serializeFilters({ ...filters, page }), { replace: true });
          clearSelection();
        }}
      />

      <ConfirmDialog {...actions.deleteDialog} />
    </div>
  );
}
