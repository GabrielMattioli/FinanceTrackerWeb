import type { ReactNode } from 'react';
import { Eye, EyeOff, Trash2 } from 'lucide-react';
import type { Transaction } from '../../types/domain';

interface IconActionProps {
  label: string;
  title?: string;
  onClick: () => void;
  variant?: 'ghost' | 'danger';
  children: ReactNode;
}

export function IconAction({ label, title, onClick, variant = 'ghost', children }: IconActionProps) {
  return (
    <button
      type="button"
      className={`btn btn-${variant} btn-sm btn-icon-sm`}
      title={title ?? label}
      aria-label={label}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

export function IgnoreToggleAction({ tx, onToggle }: { tx: Transaction; onToggle: (tx: Transaction) => void }) {
  const ignored = tx.ignore_in_reports === true;
  return (
    <IconAction
      label={ignored ? `Incluir ${tx.description} nos relatórios` : `Ignorar ${tx.description} nos relatórios`}
      title={ignored ? 'Incluir nos relatórios' : 'Ignorar nos relatórios (Transferência)'}
      onClick={() => onToggle(tx)}
    >
      {ignored ? <Eye size={13} /> : <EyeOff size={13} />}
    </IconAction>
  );
}

export function DeleteAction({ tx, onDelete }: { tx: Transaction; onDelete: (id: string) => void }) {
  return (
    <IconAction
      label={`Excluir transação ${tx.description}`}
      title="Excluir transação"
      variant="danger"
      onClick={() => onDelete(tx.id)}
    >
      <Trash2 size={13} />
    </IconAction>
  );
}
