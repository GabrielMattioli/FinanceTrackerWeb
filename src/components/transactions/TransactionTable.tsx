import { useId, type ReactNode } from 'react';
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
}: TransactionTableProps) {
  const selectAllId = useId();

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
        <div className="table-empty">{empty}</div>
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
          <tbody>
            {transactions.map((tx) => {
              const isSelected = selection.selected.has(tx.id);
              return (
                <tr key={tx.id} className={isSelected ? 'selected' : ''}>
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
