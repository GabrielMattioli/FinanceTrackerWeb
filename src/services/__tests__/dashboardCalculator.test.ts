import { describe, expect, it } from 'vitest';
import {
  classifyFlow,
  computeDashboardMetrics,
  toYearlySummary,
  type DashboardTransactionInput,
  type MonthlySummaryRow,
} from '../dashboardCalculator';

const makeTx = (overrides: Partial<DashboardTransactionInput>): DashboardTransactionInput => ({
  id: 'tx-1',
  date: '2026-05-05',
  description: 'Test Tx',
  amount: -100,
  category_id: null,
  account_id: null,
  user_id: 'user-1',
  ignore_in_reports: false,
  created_at: '2026-05-05T10:00:00Z',
  categories: null,
  ...overrides,
});

const SALARY_CAT = {
  id: 'cat-salary',
  name: 'Salário',
  color: '#10b981',
  kind: 'income',
};

const RENT_CAT = {
  id: 'cat-rent',
  name: 'Aluguel',
  color: '#ef4444',
  kind: 'essential',
};

const INTERNET_CAT = {
  id: 'cat-internet',
  name: 'Internet',
  color: '#3b82f6',
  kind: 'essential',
};

const MARKET_CAT = {
  id: 'cat-market',
  name: 'Mercado',
  color: '#f59e0b',
  kind: 'variable',
};

const SAVINGS_CAT = {
  id: 'cat-savings',
  name: 'Investimentos',
  color: '#6366f1',
  kind: 'savings',
};

describe('computeDashboardMetrics', () => {
  it('regression: does NOT subtract main income (salary) from daily expenses or category breakdown', () => {
    const transactions: DashboardTransactionInput[] = [
      // Previous month salary + expense
      makeTx({ id: 'p1', date: '2026-04-01', amount: 3000, category_id: SALARY_CAT.id, categories: SALARY_CAT }),
      makeTx({ id: 'p2', date: '2026-04-01', amount: -50, category_id: MARKET_CAT.id, categories: MARKET_CAT }),
      // Current month salary + expense on same day
      makeTx({ id: 'c1', date: '2026-05-01', amount: 3500, category_id: SALARY_CAT.id, categories: SALARY_CAT }),
      makeTx({ id: 'c2', date: '2026-05-01', amount: -80, category_id: MARKET_CAT.id, categories: MARKET_CAT }),
    ];

    const result = computeDashboardMetrics({
      transactions,
      essentialCategories: [],
      manuallyPaidCategoryIds: new Set(),
      previousMonthBalance: 1000,
      minMonthlyMainIncome: 3000,
      expectedMonthlyIncomeSetting: null,
      startDate: '2026-05-01',
      endDate: '2026-05-31',
      lastMonthStartDate: '2026-04-01',
      lastMonthEndDate: '2026-04-30',
    });

    expect(result.totalIncome).toBe(3500);
    expect(result.totalExpense).toBe(80);
    expect(result.dailyExpenses).toHaveLength(1);
    expect(result.dailyExpenses[0].day).toBe(1);
    expect(result.dailyExpenses[0].total).toBe(80);
    expect(result.prevMonthDailyExpenses).toEqual([{ day: 1, total: 50 }]);
    expect(result.categoryBreakdown).toEqual([
      { id: MARKET_CAT.id, name: 'Mercado', color: '#f59e0b', total: 80 },
    ]);
  });

  it('subtracts refunds in expense categories from totals, category breakdown, and daily expenses', () => {
    const transactions: DashboardTransactionInput[] = [
      makeTx({ id: '1', date: '2026-05-10', amount: -200, category_id: MARKET_CAT.id, categories: MARKET_CAT }),
      makeTx({ id: '2', date: '2026-05-10', amount: 50, category_id: MARKET_CAT.id, categories: MARKET_CAT }),
    ];

    const result = computeDashboardMetrics({
      transactions,
      essentialCategories: [],
      manuallyPaidCategoryIds: new Set(),
      previousMonthBalance: 0,
      minMonthlyMainIncome: 0,
      expectedMonthlyIncomeSetting: 0,
      startDate: '2026-05-01',
      endDate: '2026-05-31',
      lastMonthStartDate: '2026-04-01',
      lastMonthEndDate: '2026-04-30',
    });

    expect(result.totalIncome).toBe(0);
    expect(result.totalExpense).toBe(150);
    expect(result.dailyExpenses[0].total).toBe(150);
    expect(result.categoryBreakdown[0].total).toBe(150);
  });

  it('handles savings, ignored transactions, last-month fixed expense references, and manual paid overrides', () => {
    const transactions: DashboardTransactionInput[] = [
      // Last month rent (1200) and internet (100)
      makeTx({ id: 'p0', date: '2026-04-02', amount: -1200, category_id: RENT_CAT.id, categories: RENT_CAT }),
      makeTx({ id: 'p1', date: '2026-04-05', amount: -100, category_id: INTERNET_CAT.id, categories: INTERNET_CAT }),
      // Current month: partial rent paid (400 of 1200), savings outflow, ignored transfer, uncategorized expense
      makeTx({ id: 'c1', date: '2026-05-02', amount: -400, category_id: RENT_CAT.id, categories: RENT_CAT }),
      makeTx({ id: 'c2', date: '2026-05-03', amount: -300, category_id: SAVINGS_CAT.id, categories: SAVINGS_CAT }),
      makeTx({ id: 'c3', date: '2026-05-04', amount: -999, category_id: MARKET_CAT.id, categories: MARKET_CAT, ignore_in_reports: true }),
      makeTx({ id: 'c4', date: '2026-05-05', amount: -45.5, category_id: null, categories: null }),
    ];

    const result = computeDashboardMetrics({
      transactions,
      essentialCategories: [
        { id: RENT_CAT.id, name: RENT_CAT.name, color: RENT_CAT.color },
        { id: INTERNET_CAT.id, name: INTERNET_CAT.name, color: INTERNET_CAT.color },
      ],
      manuallyPaidCategoryIds: new Set([INTERNET_CAT.id]),
      previousMonthBalance: 2000,
      minMonthlyMainIncome: 2500,
      expectedMonthlyIncomeSetting: 3000,
      startDate: '2026-05-01',
      endDate: '2026-05-31',
      lastMonthStartDate: '2026-04-01',
      lastMonthEndDate: '2026-04-30',
    });

    expect(result.totalExpense).toBe(445.5);
    expect(result.totalSaved).toBe(300);
    expect(result.uncategorizedTotal).toBe(45.5);
    expect(result.netBalance).toBe(-745.5);
    expect(result.accumulatedBalance).toBe(1254.5);

    const rent = result.fixedExpenses.find((f) => f.id === RENT_CAT.id);
    const internet = result.fixedExpenses.find((f) => f.id === INTERNET_CAT.id);

    expect(rent).toMatchObject({
      lastMonthAmount: 1200,
      currentSpent: 400,
      pending: 800,
      isPaid: false,
      isFirstMonth: false,
    });

    expect(internet).toMatchObject({
      lastMonthAmount: 100,
      currentSpent: 0,
      pending: 0,
      isPaid: true,
      isAutoPaid: false,
      isManuallyPaid: true,
    });

    expect(result.expectedEssentialOutflow).toBe(800);
    expect(result.pendingIncome).toBe(3000);
    // accumulatedBalance (1254.5) + pendingIncome (3000) - expectedEssentialOutflow (800) = 3454.5
    expect(result.safeMoneyMargin).toBe(3454.5);
  });

  it('keeps money received back in a fixed expense apart from its charges', () => {
    const SPOTIFY_CAT = { id: 'cat-spotify', name: 'Spotify', color: '#22c55e', kind: 'essential' };
    const transactions: DashboardTransactionInput[] = [
      // Last month: plan charged, then half paid back
      makeTx({ id: 'p1', date: '2026-04-10', amount: -17.99, category_id: SPOTIFY_CAT.id, categories: SPOTIFY_CAT }),
      makeTx({ id: 'p2', date: '2026-04-12', amount: 9, category_id: SPOTIFY_CAT.id, categories: SPOTIFY_CAT }),
      // This month: share received before the plan is charged
      makeTx({ id: 'c1', date: '2026-05-02', amount: 9, category_id: SPOTIFY_CAT.id, categories: SPOTIFY_CAT }),
    ];

    const result = computeDashboardMetrics({
      transactions,
      essentialCategories: [{ id: SPOTIFY_CAT.id, name: SPOTIFY_CAT.name, color: SPOTIFY_CAT.color }],
      manuallyPaidCategoryIds: new Set(),
      previousMonthBalance: 0,
      minMonthlyMainIncome: 0,
      expectedMonthlyIncomeSetting: 0,
      startDate: '2026-05-01',
      endDate: '2026-05-31',
      lastMonthStartDate: '2026-04-01',
      lastMonthEndDate: '2026-04-30',
    });

    expect(result.fixedExpenses[0]).toMatchObject({
      lastMonthAmount: 17.99,
      currentSpent: 0,
      currentRefunded: 9,
      currentNet: 0,
      lastMonthNet: 8.99,
      pending: 17.99,
      isPaid: false,
      isAutoPaid: false,
    });
    // Month totals still net the refund against spending
    expect(result.totalExpense).toBe(-9);
  });

  it('nets refunds in the fixed expense cost without reopening a paid bill', () => {
    const GYM_CAT = { id: 'cat-gym', name: 'Gym', color: '#ef4444', kind: 'essential' };
    const gymTx = (id: string, date: string, amount: number) =>
      makeTx({ id, date, amount, category_id: GYM_CAT.id, categories: GYM_CAT });
    const november = [
      gymTx('p1', '2026-11-03', -21.8),
      gymTx('p2', '2026-11-17', -21.8),
      gymTx('p3', '2026-11-02', -29.99),
    ];
    const compute = (transactions: DashboardTransactionInput[]) =>
      computeDashboardMetrics({
        transactions,
        essentialCategories: [{ id: GYM_CAT.id, name: GYM_CAT.name, color: GYM_CAT.color }],
        manuallyPaidCategoryIds: new Set(),
        previousMonthBalance: 0,
        minMonthlyMainIncome: 0,
        expectedMonthlyIncomeSetting: 0,
        startDate: '2026-12-01',
        endDate: '2026-12-31',
        lastMonthStartDate: '2026-11-01',
        lastMonthEndDate: '2026-11-30',
      }).fixedExpenses[0];

    const twoCharges = [
      ...november,
      gymTx('c1', '2026-12-01', -21.8),
      gymTx('c2', '2026-12-01', -29.99),
      gymTx('c3', '2026-12-03', 15),
      gymTx('c4', '2026-12-15', -21.8),
    ];
    // Net (58.59) is below last month (73.59), but every charge arrived: still paid
    expect(compute(twoCharges)).toMatchObject({
      currentNet: 58.59,
      lastMonthNet: 73.59,
      pending: 0,
      isPaid: true,
      isAutoPaid: true,
      isManuallyPaid: false,
    });

    expect(compute([...twoCharges, gymTx('c5', '2026-12-29', -21.8)])).toMatchObject({
      currentSpent: 95.39,
      currentRefunded: 15,
      currentNet: 80.39,
      lastMonthNet: 73.59,
      isAutoPaid: true,
    });
  });

  it('avoids floating-point precision drift across many decimal transactions', () => {
    const transactions: DashboardTransactionInput[] = [
      makeTx({ id: '1', date: '2026-05-01', amount: -0.1, category_id: MARKET_CAT.id, categories: MARKET_CAT }),
      makeTx({ id: '2', date: '2026-05-01', amount: -0.2, category_id: MARKET_CAT.id, categories: MARKET_CAT }),
    ];

    const result = computeDashboardMetrics({
      transactions,
      essentialCategories: [],
      manuallyPaidCategoryIds: new Set(),
      previousMonthBalance: 0,
      minMonthlyMainIncome: 0,
      expectedMonthlyIncomeSetting: 0,
      startDate: '2026-05-01',
      endDate: '2026-05-31',
      lastMonthStartDate: '2026-04-01',
      lastMonthEndDate: '2026-04-30',
    });

    expect(result.totalExpense).toBe(0.3);
    expect(result.categoryBreakdown[0].total).toBe(0.3);
  });

  it('limits previous-month trend totals to the cutoff day, without touching fixed-expense references', () => {
    const transactions: DashboardTransactionInput[] = [
      makeTx({ id: 'p1', date: '2026-04-03', amount: -100, category_id: MARKET_CAT.id, categories: MARKET_CAT }),
      makeTx({ id: 'p2', date: '2026-04-20', amount: -900, category_id: MARKET_CAT.id, categories: MARKET_CAT }),
      makeTx({ id: 'p3', date: '2026-04-25', amount: 3000, category_id: SALARY_CAT.id, categories: SALARY_CAT }),
      makeTx({ id: 'p4', date: '2026-04-28', amount: -1200, category_id: RENT_CAT.id, categories: RENT_CAT }),
      makeTx({ id: 'c1', date: '2026-05-04', amount: -120, category_id: MARKET_CAT.id, categories: MARKET_CAT }),
    ];

    const base = {
      transactions,
      essentialCategories: [{ id: RENT_CAT.id, name: RENT_CAT.name, color: RENT_CAT.color }],
      manuallyPaidCategoryIds: new Set<string>(),
      previousMonthBalance: 0,
      minMonthlyMainIncome: 0,
      expectedMonthlyIncomeSetting: 0,
      startDate: '2026-05-01',
      endDate: '2026-05-31',
      lastMonthStartDate: '2026-04-01',
      lastMonthEndDate: '2026-04-30',
    };

    const midMonth = computeDashboardMetrics({ ...base, comparisonCutoffDay: 5 });
    expect(midMonth.comparisonCutoffDay).toBe(5);
    expect(midMonth.prevMonthExpense).toBe(100);
    expect(midMonth.prevMonthIncome).toBe(0);
    // Fixed expenses and the burn-down chart still use the whole previous month
    expect(midMonth.fixedExpenses[0].lastMonthAmount).toBe(1200);
    expect(midMonth.prevMonthDailyExpenses.map((d) => d.day)).toEqual([3, 20, 28]);

    const fullMonth = computeDashboardMetrics(base);
    expect(fullMonth.comparisonCutoffDay).toBeNull();
    expect(fullMonth.prevMonthExpense).toBe(2200);
    expect(fullMonth.prevMonthIncome).toBe(3000);
  });
});

describe('toYearlySummary', () => {
  it('normalizes RPC rows, fills missing months and accepts numeric strings', () => {
    const rows: MonthlySummaryRow[] = [
      { month: 1, total_income: 3000, total_expense: '1000.3', net_balance: 1499.7, has_data: true },
      { month: 2, total_income: 0, total_expense: 0, net_balance: 0, has_data: false },
    ];

    const months = toYearlySummary(rows, 2026, new Date('2026-05-15T12:00:00Z'));
    expect(months).toHaveLength(12);
    expect(months[0]).toEqual({
      month: 1,
      totalIncome: 3000,
      totalExpense: 1000.3,
      netBalance: 1499.7,
      hasData: true,
    });
    expect(months[1].hasData).toBe(false);
    expect(months[11]).toEqual({ month: 12, totalIncome: 0, totalExpense: 0, netBalance: 0, hasData: false });
    // Current month (May = index 4) is always selectable
    expect(months[4].hasData).toBe(true);
  });

  it('does not force the current month for other years', () => {
    const months = toYearlySummary([], 2025, new Date('2026-05-15T12:00:00Z'));
    expect(months.every((m) => !m.hasData)).toBe(true);
  });
});

describe('classifyFlow', () => {
  it.each([
    [1000, null, 'income'], // money in without a category
    [1000, 'income', 'income'],
    [-50, 'income', 'expense'], // money out of an income category still counts as spending
    [-50, null, 'expense'],
    [-50, 'variable', 'expense'],
    [20, 'variable', 'expense'], // refund in a spending category
    [20, 'essential', 'expense'],
    [-300, 'savings', 'savings'], // deposit
    [300, 'savings', 'savings'], // withdrawal
  ] as const)('%s in %s -> %s', (amount, kind, expected) => {
    expect(classifyFlow(amount, kind)).toBe(expected);
  });
});
