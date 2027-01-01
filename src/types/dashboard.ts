import type { TransactionRow } from './domain';

export interface CategoryBreakdownItem {
  id: string;
  name: string;
  color: string;
  total: number;
}

export interface DailyExpense {
  day: number;
  total: number;
  transactions: TransactionRow[];
}

export interface FixedExpense {
  id: string;
  name: string;
  color: string;
  /** Gross charges in the previous month (money received back is not netted). */
  lastMonthAmount: number;
  /** Gross charges this month. */
  currentSpent: number;
  /** Money received back into the category this month (e.g. a shared plan split). */
  currentRefunded: number;
  /** Real cost this month: charges minus money received back, never below zero. */
  currentNet: number;
  /** Real cost in the previous month: charges minus money received back, never below zero. */
  lastMonthNet: number;
  pending: number;
  /** Paid automatically (isAutoPaid) or by hand (isManuallyPaid). */
  isPaid: boolean;
  /** This month's charges reached the previous month's. */
  isAutoPaid: boolean;
  isManuallyPaid: boolean;
  isFirstMonth: boolean;
}

export interface DashboardData {
  totalIncome: number;
  totalExpense: number;
  totalSaved: number;
  netBalance: number;
  accumulatedBalance: number;
  previousMonthBalance: number;
  safeMoneyMargin: number;
  expectedEssentialOutflow: number;
  expectedTotalIncome: number;
  pendingIncome: number;
  categoryBreakdown: CategoryBreakdownItem[];
  uncategorizedTotal: number;
  dailyExpenses: DailyExpense[];
  prevMonthDailyExpenses: { day: number; total: number }[];
  fixedExpenses: FixedExpense[];
  prevMonthIncome: number;
  prevMonthExpense: number;
  prevMonthSaved: number;
  /** Day of month the prevMonth* totals are cut at (month in progress), or null for full month. */
  comparisonCutoffDay: number | null;
}
