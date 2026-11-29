import type { LucideIcon } from 'lucide-react';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  hint?: string;
  /** Less vertical padding, for use inside cards. */
  compact?: boolean;
}

export function EmptyState({ icon: Icon, title, hint, compact = false }: EmptyStateProps) {
  return (
    <div className={`table-empty ${compact ? 'table-empty-compact' : ''}`}>
      <div className="empty-icon" aria-hidden="true">
        <Icon size={32} strokeWidth={1.5} />
      </div>
      <p>{title}</p>
      {hint && <span>{hint}</span>}
    </div>
  );
}
