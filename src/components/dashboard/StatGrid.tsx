import { ArrowDownRight, ArrowUpRight, PiggyBank, Scale, TrendingDown, TrendingUp, type LucideIcon } from 'lucide-react';
import { AnimatedMoney } from './AnimatedMoney';
import type { DashboardData } from '../../types/dashboard';

interface TrendInfo {
    pct: number;
    direction: 'up' | 'down' | 'neutral';
    favorable: boolean;
}

function getTrend(current: number, previous: number, invertFavorable = false): TrendInfo | null {
    if (previous === 0 && current === 0) return null;
    if (previous === 0) return { pct: 100, direction: 'up', favorable: !invertFavorable };

    // Divide by |previous| so the sign follows the change: going from −210 to +740 is a rise.
    const pct = ((current - previous) / Math.abs(previous)) * 100;
    const direction = pct > 0 ? 'up' : pct < 0 ? 'down' : 'neutral';
    const favorable = invertFavorable ? pct <= 0 : pct >= 0;

    return { pct: Math.abs(pct), direction, favorable };
}

function TrendBadge({ trend, comparisonLabel }: { trend: TrendInfo | null; comparisonLabel: string }) {
    if (!trend || trend.direction === 'neutral') return null;

    const Icon = trend.direction === 'up' ? TrendingUp : TrendingDown;

    return (
        <div title={comparisonLabel} className={`trend-badge ${trend.favorable ? 'is-favorable' : 'is-unfavorable'}`}>
            <Icon size={12} aria-hidden="true" />
            {trend.pct.toFixed(1)}%
            <span className="sr-only"> {comparisonLabel}</span>
        </div>
    );
}

type StatType = 'income' | 'expense' | 'saved' | 'net';

const STAT_ICONS: Record<StatType, LucideIcon> = {
    income: ArrowUpRight,
    expense: ArrowDownRight,
    saved: PiggyBank,
    net: Scale,
};

function StatCard({ label, value, type, baseCurrency, trend = null, comparisonLabel = '', note = null, animate = false, index = 0 }: {
    label: string;
    value: number;
    type: StatType;
    baseCurrency: string;
    trend?: TrendInfo | null;
    comparisonLabel?: string;
    note?: string | null;
    /** Count the value up as the card arrives (dashboard entrance). */
    animate?: boolean;
    /** Position in the grid, to stagger the count with the card's arrival. */
    index?: number;
}) {
    const Icon = STAT_ICONS[type];
    return (
        <div className={`stat-card ${type}`}>
            <div className="stat-icon" aria-hidden="true">
                <Icon size={20} />
            </div>
            <div className="stat-info">
                <div className="stat-label">{label}</div>
                <div className="stat-value">
                    <AnimatedMoney value={value} currency={baseCurrency} animate={animate} delayMs={180 + index * 70} />
                </div>
                <TrendBadge trend={trend} comparisonLabel={comparisonLabel} />
                {note && <div className="stat-note">{note}</div>}
            </div>
        </div>
    );
}

export default function StatGrid({ data, baseCurrency, year, month, animateEntrance = false }: { data: DashboardData | null; baseCurrency: string; year: number; month: number; animateEntrance?: boolean }) {
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth() + 1;

    // Show Net Balance only for past months
    const isPastMonth = year < currentYear || (year === currentYear && month < currentMonth);

    // Calculate trends vs previous month
    const incomeTrend = getTrend(data?.totalIncome ?? 0, data?.prevMonthIncome ?? 0);
    const expenseTrend = getTrend(data?.totalExpense ?? 0, data?.prevMonthExpense ?? 0, true);
    const savedTrend = getTrend(data?.totalSaved ?? 0, data?.prevMonthSaved ?? 0);

    const cutoff = data?.comparisonCutoffDay ?? null;
    const comparisonLabel = cutoff
        ? `vs. dias 1–${cutoff} do mês anterior`
        : 'vs. mês anterior';

    return (
        <div className="stat-grid">
            <StatCard label="Total de Entradas" value={data?.totalIncome ?? 0} type="income" baseCurrency={baseCurrency} animate={animateEntrance} index={0} trend={incomeTrend} comparisonLabel={comparisonLabel} />
            <StatCard label="Total de Saídas" value={data?.totalExpense ?? 0} type="expense" baseCurrency={baseCurrency} animate={animateEntrance} index={1} trend={expenseTrend} comparisonLabel={comparisonLabel} />
            <StatCard label="Total Poupado" value={data?.totalSaved ?? 0} type="saved" baseCurrency={baseCurrency} animate={animateEntrance} index={2} trend={savedTrend} comparisonLabel={comparisonLabel} />
            {isPastMonth && (
                <StatCard
                    label="Saldo Líquido"
                    value={data?.netBalance ?? 0}
                    type="net"
                    baseCurrency={baseCurrency}
                    animate={animateEntrance}
                    index={3}
                />
            )}
        </div>
    );
}
