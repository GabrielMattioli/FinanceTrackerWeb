import { useId, useLayoutEffect, useRef, type AnimationEvent, type ReactNode } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import { formatDate } from '../../utils/formatters';
import { SignedAmount } from '../ui/SignedAmount';
import type { Transaction } from '../../types/domain';
import type { SortDirection, TransactionSortBy } from '../../api/transactions';

export interface TableSelection {
  selected: ReadonlySet<string>;
  allSelected: boolean;
  toggleSelect: (id: string) => void;
  toggleAll: () => void;
}

export interface TableSort {
  by: TransactionSortBy;
  order: SortDirection;
  onToggle: (column: TransactionSortBy) => void;
}

interface TransactionTableProps {
  transactions: readonly Transaction[];
  loading: boolean;
  /** Shown when there are no rows. */
  empty: ReactNode;
  baseCurrency: string;
  selection: TableSelection;
  /** Makes Data and Valor sortable when provided. */
  sort?: TableSort;
  /** Adds a "Categoria" column. */
  renderCategory?: (tx: Transaction) => ReactNode;
  renderActions: (tx: Transaction) => ReactNode;
  actionsHeader?: string;
  actionsWidth?: number;
  /**
   * Rows just categorized: they flash green and slide out; onRowLeft fires when that
   * animation ends, so the page can drop them. Remaining rows glide into the gap.
   */
  leavingIds?: ReadonlySet<string>;
  onRowLeft?: (id: string) => void;
}

const prefersReducedMotion = () =>
  typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * FLIP: after each commit, rows whose position changed are animated from where they were,
 * so when a row leaves, the ones below slide up instead of jumping.
 */
function useRowGlide(enabled: boolean) {
  const bodyRef = useRef<HTMLTableSectionElement>(null);
  const tops = useRef(new Map<string, number>());

  useLayoutEffect(() => {
    const body = bodyRef.current;
    if (!enabled || !body) return;
    const reduce = prefersReducedMotion();
    const next = new Map<string, number>();
    for (const row of body.querySelectorAll<HTMLTableRowElement>('tr[data-id]')) {
      const id = row.dataset.id ?? '';
      const top = row.offsetTop;
      next.set(id, top);
      const previous = tops.current.get(id);
      if (!reduce && previous !== undefined && previous !== top) {
        row.animate(
          [{ transform: `translateY(${previous - top}px)` }, { transform: 'none' }],
          { duration: 320, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' },
        );
      }
    }
    tops.current = next;
  });

  return bodyRef;
}

function SortableHeader({
  column,
  label,
  sort,
  align = 'left',
}: {
  column: TransactionSortBy;
  label: string;
  sort?: TableSort;
  align?: 'left' | 'right';
}) {
  if (!sort) return <th style={{ textAlign: align }}>{label}</th>;

  const active = sort.by === column;
  const Icon = !active ? ArrowUpDown : sort.order === 'asc' ? ArrowUp : ArrowDown;
  const ariaSort = !active ? 'none' : sort.order === 'asc' ? 'ascending' : 'descending';

  return (
    <th style={{ textAlign: align }} aria-sort={ariaSort}>
      <button type="button" className="btn btn-ghost btn-sm th-sort" onClick={() => sort.onToggle(column)}>
        {label} <Icon size={11} aria-hidden="true" />
      </button>
    </th>
  );
}

export function TransactionTable({
  transactions,
  loading,
  empty,
  baseCurrency,
  selection,
  sort,
  renderCategory,
  renderActions,
  actionsHeader = '',
  actionsWidth = 120,
  leavingIds,
  onRowLeft,
}: TransactionTableProps) {
  const selectAllId = useId();
  const bodyRef = useRowGlide(leavingIds !== undefined);

  const handleRowAnimationEnd = (id: string) => (event: AnimationEvent<HTMLTableRowElement>) => {
    // rowCategorizedCalm is the reduced-motion variant.
    if (event.animationName.startsWith('rowCategorized')) onRowLeft?.(id);
  };

  if (loading) {
    return (
      <div className="card" style={{ padding: 0 }}>
        <div className="loading-page" role="status">
          <span className="spinner" /> Carregando...
        </div>
      </div>
    );
  }

  if (transactions.length === 0) {
    return (
      <div className="card" style={{ padding: 0 }}>
        {empty}
      </div>
    );
  }

  return (
    <div className="card" style={{ padding: 0 }}>
      <div className="table-wrapper">
        <div className="mobile-select-all">
          <input
            type="checkbox"
            className="custom-checkbox"
            checked={selection.allSelected}
            onChange={selection.toggleAll}
            id={selectAllId}
          />
          <label htmlFor={selectAllId}>Selecionar todas</label>
        </div>
        <table className="responsive-table">
          <thead>
            <tr>
              <th style={{ width: 44 }}>
                <input
                  type="checkbox"
                  className="custom-checkbox"
                  checked={selection.allSelected}
                  onChange={selection.toggleAll}
                  aria-label="Selecionar todas as transações"
                />
              </th>
              <SortableHeader column="date" label="Data" sort={sort} />
              <th>Descrição</th>
              {renderCategory && <th>Categoria</th>}
              <SortableHeader column="amount" label="Valor" sort={sort} align="right" />
              <th style={{ width: actionsWidth }}>{actionsHeader}</th>
            </tr>
          </thead>
          <tbody ref={bodyRef}>
            {transactions.map((tx) => {
              const isSelected = selection.selected.has(tx.id);
              const isLeaving = leavingIds?.has(tx.id) ?? false;
              const rowClass = [isSelected && 'selected', isLeaving && 'is-leaving'].filter(Boolean).join(' ');
              return (
                <tr
                  key={tx.id}
                  data-id={tx.id}
                  className={rowClass}
                  aria-hidden={isLeaving || undefined}
                  onAnimationEnd={isLeaving ? handleRowAnimationEnd(tx.id) : undefined}
                >
                  <td data-label="">
                    <input
                      type="checkbox"
                      className="custom-checkbox"
                      checked={isSelected}
                      onChange={() => selection.toggleSelect(tx.id)}
                      aria-label={`Selecionar transação ${tx.description}`}
                    />
                  </td>
                  <td data-label="Data" className="tx-date">
                    {formatDate(tx.date)}
                  </td>
                  <td data-label="Descrição" className="tx-description" title={tx.description}>
                    {tx.description}
                  </td>
                  {renderCategory && <td data-label="Categoria">{renderCategory(tx)}</td>}
                  <td data-label="Valor" className={`tx-amount ${tx.ignore_in_reports ? 'is-ignored' : ''}`}>
                    <SignedAmount amount={tx.amount} currency={baseCurrency} />
                  </td>
                  <td data-label="Ações">
                    <div className="row-actions">{renderActions(tx)}</div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
