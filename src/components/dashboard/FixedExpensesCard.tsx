import { useState, type CSSProperties } from 'react';
import { ShieldCheck, AlertCircle, CheckCircle2, Circle } from 'lucide-react';
import toast from 'react-hot-toast';
import { formatMoney } from '../../utils/formatters';
import { useToggleCategoryPaid } from '../../hooks/queries/useDashboardQueries';
import type { DashboardData, FixedExpense } from '../../types/dashboard';

function progressPct(expense: FixedExpense): number {
  if (expense.lastMonthAmount > 0) {
    return Math.min(100, Math.max(0, (expense.currentSpent / expense.lastMonthAmount) * 100));
  }
  return expense.currentSpent > 0 ? 100 : 0;
}

function ExpenseStatus({ expense, money }: { expense: FixedExpense; money: (value: number) => string }) {
  if (expense.isPaid) {
    const overspent = expense.lastMonthAmount > 0 && expense.currentNet > expense.lastMonthNet;
    return (
      <span className="fixed-status fixed-status-paid">
        <ShieldCheck size={16} aria-hidden="true" /> Pago
        {overspent && ` (+${money(expense.currentNet - expense.lastMonthNet)})`}
      </span>
    );
  }
  if (expense.lastMonthAmount === 0) {
    return <span className="fixed-status">Sem histórico</span>;
  }
  return (
    <span className="fixed-status fixed-status-pending">
      <AlertCircle size={16} aria-hidden="true" /> Pendente: {money(expense.pending)}
    </span>
  );
}

export default function FixedExpensesCard({
  data,
  baseCurrency,
  year,
  month,
}: {
  data: DashboardData | null;
  baseCurrency: string;
  year: number;
  month: number;
}) {
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const togglePaidMutation = useToggleCategoryPaid();
  const money = (value: number) => formatMoney(value, baseCurrency);

  const handleToggle = async (expense: FixedExpense) => {
    try {
      setLoadingId(expense.id);
      await togglePaidMutation.mutateAsync({
        categoryId: expense.id,
        year,
        month,
        isPaid: !expense.isManuallyPaid,
      });
      toast.success(expense.isManuallyPaid ? 'Marcado como pendente' : 'Marcado como pago');
    } catch {
      toast.error('Erro ao atualizar status');
    } finally {
      setLoadingId(null);
    }
  };

  const fixedExpenses = data?.fixedExpenses ?? [];
  if (fixedExpenses.length === 0) return null;

  return (
    <div className="card fixed-expenses-card">
      <div className="card-header">
        <h3 className="card-title">Contas Fixas — Acompanhamento</h3>
        <span className="card-subtitle">Referência: gasto do mês anterior</span>
      </div>
      <ul className="fixed-list">
        {fixedExpenses.map((expense) => {
          const pct = progressPct(expense);
          return (
            <li key={expense.id} className="fixed-item" style={{ '--item-color': expense.color } as CSSProperties}>
              <div className="fixed-item-name">
                <span className="category-dot" aria-hidden="true" />
                <span>{expense.name}</span>
              </div>
              <div className="fixed-item-row">
                <span>
                  Gasto: {money(expense.currentNet)}
                  {expense.currentRefunded > 0 && (
                    <>
                      {' '}
                      · Cobrado: {money(expense.currentSpent)} · Recebido: {money(expense.currentRefunded)}
                    </>
                  )}
                </span>
                <div className="fixed-item-actions">
                  <ExpenseStatus expense={expense} money={money} />
                  {expense.isAutoPaid ? (
                    // The charges already prove it is paid, so there is nothing to toggle.
                    <span
                      className="fixed-toggle is-paid is-auto"
                      role="img"
                      title="Pagamento detectado automaticamente"
                      aria-label={`${expense.name}: pagamento detectado automaticamente`}
                    >
                      <CheckCircle2 size={18} />
                    </span>
                  ) : (
                    <button
                      type="button"
                      className={`fixed-toggle ${expense.isManuallyPaid ? 'is-paid' : ''}`}
                      onClick={() => void handleToggle(expense)}
                      disabled={loadingId === expense.id}
                      aria-pressed={expense.isManuallyPaid}
                      title={expense.isManuallyPaid ? 'Desmarcar pagamento manual' : 'Marcar como pago'}
                      aria-label={
                        expense.isManuallyPaid
                          ? `Desmarcar ${expense.name} como paga`
                          : `Marcar ${expense.name} como paga`
                      }
                    >
                      {expense.isManuallyPaid ? <CheckCircle2 size={18} /> : <Circle size={18} />}
                    </button>
                  )}
                </div>
              </div>
              <div
                className="fixed-progress"
                role="progressbar"
                aria-label={`${expense.name}: ${pct.toFixed(0)}% do mês anterior`}
                aria-valuenow={Math.round(pct)}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div className={`fixed-progress-fill ${expense.isPaid ? 'is-paid' : ''}`} style={{ width: `${pct}%` }} />
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
