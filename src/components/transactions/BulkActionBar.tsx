import type { ReactNode } from 'react';
import { CheckSquare } from 'lucide-react';

interface BulkActionBarProps {
  count: number;
  onCancel: () => void;
  children: ReactNode;
}

export function BulkActionBar({ count, onCancel, children }: BulkActionBarProps) {
  if (count === 0) return null;

  return (
    <div className="bulk-bar" role="region" aria-label="Ações em lote">
      <CheckSquare size={16} style={{ color: 'var(--accent)' }} aria-hidden="true" />
      <span className="bulk-count">{count} selecionadas</span>
      {children}
      <button type="button" className="btn btn-ghost btn-sm" onClick={onCancel}>
        Cancelar
      </button>
    </div>
  );
}
