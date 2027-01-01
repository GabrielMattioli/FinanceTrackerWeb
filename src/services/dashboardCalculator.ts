import type { DashboardData, FixedExpense } from '../types/dashboard';
import { toCategoryKind, type CategoryKind, type TransactionRow, type YearlyMonthSummary } from '../types/domain';
import { fromCents, roundCurrency, toCents } from '../utils/money';

export interface DashboardCategoryJoin {
  id: string;
  name: string;
  color: string | null;
  kind: string;
}

export interface DashboardTransactionInput extends TransactionRow {
  categories: DashboardCategoryJoin | null;
}

export interface EssentialCategoryInput {
  id: string;
  name: string;
  color: string | null;
}

export interface ComputeDashboardParams {
  transactions: readonly DashboardTransactionInput[];
  essentialCategories: readonly EssentialCategoryInput[];
  manuallyPaidCategoryIds: ReadonlySet<string>;
  previousMonthBalance: number;
  minMonthlyMainIncome: number;
  expectedMonthlyIncomeSetting: number | null | undefined;
  startDate: string;
  endDate: string;
  lastMonthStartDate: string;
  lastMonthEndDate: string;
  /**
   * When set, previous-month totals used for trends (prevMonthIncome/Expense/Saved)
   * only include days 1..cutoff, so a month in progress is compared like-for-like.
   */
  comparisonCutoffDay?: number | null;
}

/** One row returned by the get_my_monthly_summary RPC (aggregated in Postgres). */
export interface MonthlySummaryRow {
  month: number;
  total_income: number | string | null;
  total_expense: number | string | null;
  net_balance: number | string | null;
  has_data: boolean | null;
}

const DEFAULT_CATEGORY_COLOR = '#6366f1';

/** Where a transaction's money goes in the month totals. */
type Flow = 'income' | 'expense' | 'savings';

interface FlowTotals {
  incomeCents: number;
  expenseCents: number;
  savedCents: number;
}

/**
 * - savings categories: deposits (negative) add to "saved", withdrawals subtract;
 * - money in (>= 0) without a category or in an income category: income;
 * - everything else is spending; a positive amount in a spending category is a
 *   refund and reduces the expense.
 */
export function classifyFlow(amountCents: number, kind: CategoryKind | null): Flow {
  if (kind === 'savings') return 'savings';
  if (amountCents >= 0 && (kind === null || kind === 'income')) return 'income';
  return 'expense';
}

function addFlow(totals: FlowTotals, flow: Flow, amountCents: number): void {
  if (flow === 'income') totals.incomeCents += amountCents;
  else if (flow === 'expense') totals.expenseCents -= amountCents;
  else totals.savedCents -= amountCents;
}

function getOrCreate<K, V>(map: Map<K, V>, key: K, create: () => V): V {
  let value = map.get(key);
  if (value === undefined) {
    value = create();
    map.set(key, value);
  }
  return value;
}

export function computeDashboardMetrics(params: ComputeDashboardParams): DashboardData {
  const {
    transactions,
    essentialCategories,
    manuallyPaidCategoryIds,
    previousMonthBalance,
    minMonthlyMainIncome,
    expectedMonthlyIncomeSetting,
    startDate,
    endDate,
    lastMonthStartDate,
    lastMonthEndDate,
    comparisonCutoffDay = null,
  } = params;

  const previousMonthBalanceCents = toCents(Number(previousMonthBalance) || 0);

  const current: FlowTotals = { incomeCents: 0, expenseCents: 0, savedCents: 0 };
  const previous: FlowTotals = { incomeCents: 0, expenseCents: 0, savedCents: 0 };
  let uncategorizedCents = 0;

  const categoryMap = new Map<string, { id: string; name: string; color: string; totalCents: number }>();
  const dailyMap = new Map<number, { day: number; totalCents: number; transactions: TransactionRow[] }>();
  const prevMonthDailyMap = new Map<number, { day: number; totalCents: number }>();
  // Paid/pending compares gross charges only. Money coming back into an essential
  // category (e.g. someone paying their share of a shared plan) is tracked apart, so
  // it never reopens a paid bill or hides the charge that is still to come. The net
  // amounts are what the bill really cost.
  const essentialCatHistory = new Map<
    string,
    {
      lastMonthCents: number;
      lastMonthRefundedCents: number;
      currentSpentCents: number;
      currentRefundedCents: number;
      name: string;
      color: string;
    }
  >();

  const essentialEntry = (cat: { id: string; name: string; color: string | null }) =>
    getOrCreate(essentialCatHistory, cat.id, () => ({
      lastMonthCents: 0,
      lastMonthRefundedCents: 0,
      currentSpentCents: 0,
      currentRefundedCents: 0,
      name: cat.name,
      color: cat.color || DEFAULT_CATEGORY_COLOR,
    }));

  for (const category of essentialCategories) {
    essentialEntry(category);
  }

  for (const tx of transactions) {
    if (tx.ignore_in_reports) continue;

    const amountCents = toCents(Number(tx.amount));
    const cat = tx.categories;
    const kind = cat ? toCategoryKind(cat.kind) : null;
    const flow = classifyFlow(amountCents, kind);
    const day = parseInt(tx.date.split('-')[2], 10);

    if (tx.date >= lastMonthStartDate && tx.date <= lastMonthEndDate) {
      // Trend totals compare like-for-like days while the selected month is in progress.
      if (comparisonCutoffDay === null || day <= comparisonCutoffDay) {
        addFlow(previous, flow, amountCents);
      }
      if (flow === 'expense') {
        getOrCreate(prevMonthDailyMap, day, () => ({ day, totalCents: 0 })).totalCents -= amountCents;
      }
      if (cat && kind === 'essential') {
        const entry = essentialEntry(cat);
        if (amountCents < 0) entry.lastMonthCents -= amountCents;
        else entry.lastMonthRefundedCents += amountCents;
      }
    } else if (tx.date >= startDate && tx.date <= endDate) {
      addFlow(current, flow, amountCents);

      if (flow === 'expense') {
        const daily = getOrCreate(dailyMap, day, () => ({ day, totalCents: 0, transactions: [] as TransactionRow[] }));
        daily.totalCents -= amountCents;
        daily.transactions.push(tx);
        if (!cat) uncategorizedCents -= amountCents;
      }

      // Spending categories only (income and savings are not "where the money went").
      if (cat && (kind === 'essential' || kind === 'variable')) {
        getOrCreate(categoryMap, cat.id, () => ({
          id: cat.id,
          name: cat.name,
          color: cat.color || DEFAULT_CATEGORY_COLOR,
          totalCents: 0,
        })).totalCents -= amountCents;
        if (kind === 'essential') {
          const entry = essentialEntry(cat);
          if (amountCents < 0) entry.currentSpentCents -= amountCents;
          else entry.currentRefundedCents += amountCents;
        }
      }
    }
  }

  const totalIncomeCents = current.incomeCents;
  const totalExpenseCents = current.expenseCents;
  const totalSavedCents = current.savedCents;
  const prevMonthIncomeCents = previous.incomeCents;
  const prevMonthExpenseCents = previous.expenseCents;
  const prevMonthSavedCents = previous.savedCents;

  const netBalanceCents = totalIncomeCents - totalExpenseCents - totalSavedCents;
  const accumulatedBalanceCents = previousMonthBalanceCents + netBalanceCents;

  const categoryBreakdown = Array.from(categoryMap.values())
    .filter((c) => c.totalCents > 0)
    .map((c) => ({
      id: c.id,
      name: c.name,
      color: c.color,
      total: fromCents(c.totalCents),
    }));

  const dailyExpenses = Array.from(dailyMap.values())
    .sort((a, b) => a.day - b.day)
    .map((d) => ({
      day: d.day,
      total: fromCents(d.totalCents),
      transactions: d.transactions,
    }));

  const prevMonthDailyExpenses = Array.from(prevMonthDailyMap.values())
    .sort((a, b) => a.day - b.day)
    .map((d) => ({
      day: d.day,
      total: fromCents(d.totalCents),
    }));

  let expectedEssentialOutflowCents = 0;
  const fixedExpenses: FixedExpense[] = [];

  for (const [catId, data] of essentialCatHistory.entries()) {
    const isAutoPaid = data.currentSpentCents >= data.lastMonthCents && data.lastMonthCents > 0;
    const isManuallyPaid = manuallyPaidCategoryIds.has(catId);
    const isPaid = isAutoPaid || isManuallyPaid;
    const pendingCents = isPaid ? 0 : Math.max(0, data.lastMonthCents - data.currentSpentCents);

    expectedEssentialOutflowCents += pendingCents;

    fixedExpenses.push({
      id: catId,
      name: data.name,
      color: data.color,
      lastMonthAmount: fromCents(data.lastMonthCents),
      currentSpent: fromCents(data.currentSpentCents),
      currentRefunded: fromCents(data.currentRefundedCents),
      currentNet: fromCents(Math.max(0, data.currentSpentCents - data.currentRefundedCents)),
      lastMonthNet: fromCents(Math.max(0, data.lastMonthCents - data.lastMonthRefundedCents)),
      pending: fromCents(pendingCents),
      isPaid,
      isAutoPaid,
      isManuallyPaid,
      isFirstMonth: data.lastMonthCents === 0,
    });
  }

  fixedExpenses.sort((a, b) => b.lastMonthAmount - a.lastMonthAmount || a.name.localeCompare(b.name));

  const hasValidExpectedSetting =
    expectedMonthlyIncomeSetting !== null &&
    expectedMonthlyIncomeSetting !== undefined &&
    Number.isFinite(Number(expectedMonthlyIncomeSetting));

  const baseExpectedIncomeCents = hasValidExpectedSetting
    ? toCents(Number(expectedMonthlyIncomeSetting))
    : toCents(Number(minMonthlyMainIncome) || 0);

  const pendingIncomeCents = Math.max(0, baseExpectedIncomeCents - totalIncomeCents);
  const expectedTotalIncomeCents = totalIncomeCents + pendingIncomeCents;
  const safeMoneyMarginCents =
    accumulatedBalanceCents + pendingIncomeCents - expectedEssentialOutflowCents;

  return {
    totalIncome: fromCents(totalIncomeCents),
    totalExpense: fromCents(totalExpenseCents),
    totalSaved: fromCents(totalSavedCents),
    netBalance: fromCents(netBalanceCents),
    accumulatedBalance: fromCents(accumulatedBalanceCents),
    previousMonthBalance: fromCents(previousMonthBalanceCents),
    safeMoneyMargin: fromCents(safeMoneyMarginCents),
    expectedEssentialOutflow: fromCents(expectedEssentialOutflowCents),
    expectedTotalIncome: fromCents(expectedTotalIncomeCents),
    pendingIncome: fromCents(pendingIncomeCents),
    categoryBreakdown,
    uncategorizedTotal: fromCents(uncategorizedCents),
    dailyExpenses,
    prevMonthDailyExpenses,
    fixedExpenses,
    prevMonthIncome: fromCents(prevMonthIncomeCents),
    prevMonthExpense: fromCents(prevMonthExpenseCents),
    prevMonthSaved: fromCents(prevMonthSavedCents),
    comparisonCutoffDay,
  };
}

/**
 * Normalizes the 12 rows from get_my_monthly_summary into YearlyMonthSummary[].
 * Missing months are filled with zeros, and the current real month is always
 * marked as having data so it stays selectable in the month bar.
 */
export function toYearlySummary(
  rows: readonly MonthlySummaryRow[],
  year: number,
  now: Date = new Date()
): YearlyMonthSummary[] {
  const byMonth = new Map(rows.map((row) => [Number(row.month), row]));
  const isCurrentYear = now.getFullYear() === year;
  const currentMonth = now.getMonth() + 1;

  return Array.from({ length: 12 }, (_, i) => {
    const month = i + 1;
    const row = byMonth.get(month);
    return {
      month,
      totalIncome: roundCurrency(Number(row?.total_income ?? 0)),
      totalExpense: roundCurrency(Number(row?.total_expense ?? 0)),
      netBalance: roundCurrency(Number(row?.net_balance ?? 0)),
      hasData: Boolean(row?.has_data) || (isCurrentYear && month === currentMonth),
    };
  });
}
