import type { CSSProperties } from 'react';
import { ShieldCheck, AlertCircle, Info, TrendingDown, Target, type LucideIcon } from 'lucide-react';
import { formatMoney } from '../../utils/formatters';
import { AnimatedMoney } from './AnimatedMoney';
import type { DashboardData } from '../../types/dashboard';

interface MarginStatus {
  /** Theme token, so the color adapts to light/dark. */
  color: string;
  label: string;
  message: string;
  Icon: LucideIcon;
}

function marginStatus(safe: number, safePct: number): MarginStatus {
  if (safe <= 0) {
    return { color: 'var(--expense)', label: 'Crítico', message: 'Saldo livre esgotado! Foque apenas no essencial.', Icon: AlertCircle };
  }
  if (safePct < 15) {
    return { color: 'var(--caution)', label: 'Aperto', message: 'Quase todo o seu saldo projetado está comprometido.', Icon: AlertCircle };
  }
  if (safePct < 30) {
    return { color: 'var(--warning)', label: 'Atenção', message: 'Sua folga é pequena. Cuidado com gastos não planejados.', Icon: Info };
  }
  if (safePct < 50) {
    return { color: 'var(--income)', label: 'Saudável', message: 'Você tem uma boa margem para lazer e imprevistos.', Icon: ShieldCheck };
  }
  return { color: 'var(--info)', label: 'Excelente', message: 'Grande parte da sua renda está livre! Ótimo momento para investir.', Icon: ShieldCheck };
}

export default function SafetyMarginCard({ data, baseCurrency, animateEntrance = false }: { data: DashboardData | null; baseCurrency: string; animateEntrance?: boolean }) {
  const accumulated = Number(data?.accumulatedBalance ?? data?.netBalance ?? 0);
  const pendingIncome = Number(data?.pendingIncome || 0);
  const projected = accumulated + pendingIncome;
  const safe = Number(data?.safeMoneyMargin || 0);
  const fixedPending = Number(data?.expectedEssentialOutflow || 0);
  const reserved = Math.max(0, projected - safe);

  const status = marginStatus(safe, projected > 0 ? (safe / projected) * 100 : 0);
  const reservedPct = projected > 0 ? Math.min(100, (reserved / projected) * 100) : 100;
  const freePct = projected > 0 ? Math.max(0, 100 - reservedPct) : 0;
  const money = (value: number) => formatMoney(value, baseCurrency);

  return (
    <div className="card safety-card" style={{ '--status-color': status.color } as CSSProperties}>
      <div className="safety-status-label">
        <status.Icon size={18} aria-hidden="true" />
        <span>Saúde Financeira: Margem de Segurança</span>
      </div>

      <div className="safety-hero">
        <div className="safety-hero-label">Livre para Gastar</div>
        <div className="safety-hero-value">
          <AnimatedMoney value={safe} currency={baseCurrency} animate={animateEntrance} delayMs={380} />
        </div>
        <div className="safety-pills">
          <span className="safety-pill">
            Total Projetado: <strong>{money(projected)}</strong>
          </span>
          <span className="safety-pill">
            Contas Fixas: <strong>{money(fixedPending)}</strong>
          </span>
        </div>
      </div>

      <div
        className="safety-bar"
        role="img"
        aria-label={`Comprometido ${reservedPct.toFixed(0)}%, folga ${freePct.toFixed(0)}%`}
      >
        <div className="safety-bar-reserved" style={{ width: `${reservedPct}%` }} />
        <div className="safety-bar-free" style={{ width: `${freePct}%` }} />
      </div>

      <div className="safety-legend">
        <span>
          <span className="legend-dot legend-dot-status" aria-hidden="true" /> Comprometido ({reservedPct.toFixed(0)}%)
        </span>
        <span>
          <span className="legend-dot legend-dot-muted" aria-hidden="true" /> Folga ({freePct.toFixed(0)}%)
        </span>
      </div>

      {safe <= 0 && (
        <div className="safety-overflow">
          <TrendingDown size={14} aria-hidden="true" /> Excedido em {money(Math.abs(safe))}
        </div>
      )}

      <div className="safety-tip">
        <Target size={16} aria-hidden="true" />
        <span>
          <strong>{status.label}:</strong> {status.message} (Despesas Fixas Pendentes: <strong>{money(fixedPending)}</strong>
          {pendingIncome > 0 && (
            <>
              , Receita Pendente Esperada: <strong>{money(pendingIncome)}</strong>
            </>
          )}
          )
        </span>
      </div>
    </div>
  );
}
