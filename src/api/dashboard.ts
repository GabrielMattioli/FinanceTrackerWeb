import type { PostgrestError } from '@supabase/supabase-js';
import { supabase } from '../supabaseClient';
import { fetchAllPages, getAuthenticatedUser } from './common';
import {
  computeDashboardMetrics,
  computeYearlySummary,
  type DashboardTransactionInput,
  type YearlyTransactionInput,
} from '../services/dashboardCalculator';
import { isSameMonth, monthRange, previousMonth, toMonthKey } from '../utils/date';
import type { DashboardData } from '../types/dashboard';
import type { YearlyMonthSummary } from '../types/domain';

type PageResult<T> = PromiseLike<{ data: T[] | null; error: PostgrestError | null }>;

export const getDashboardSummary = async (year: number, month: number): Promise<DashboardData> => {
  const { start: startDate, end: endDate } = monthRange(year, month);
  const prev = previousMonth(year, month);
  const { start: lastMonthStartDate, end: lastMonthEndDate } = monthRange(prev.year, prev.month);

  // While the selected month is still running, compare it against the same days
  // of the previous month instead of the whole previous month.
  const now = new Date();
  const comparisonCutoffDay = isSameMonth(year, month, now) ? now.getDate() : null;

  // RLS scopes every query below to the signed-in user; the RPCs use auth.uid().
  const [transactions, prevBalanceRes, minIncomeRes, settingsRes, essentialCatsRes, paidStateRes] =
    await Promise.all([
      fetchAllPages<DashboardTransactionInput>(
        (from, to) =>
          supabase
            .from('transactions')
            .select('*, categories(id, name, color, is_essential, is_savings, is_main_income)')
            .gte('date', lastMonthStartDate)
            .lte('date', endDate)
            .order('date', { ascending: true })
            .order('id', { ascending: true })
            .range(from, to) as unknown as PageResult<DashboardTransactionInput>
      ),
      supabase.rpc('get_my_balance_before_date', { target_date: startDate }),
      supabase.rpc('get_my_min_monthly_main_income'),
      supabase.from('settings').select('expected_monthly_income').maybeSingle(),
      supabase.from('categories').select('id, name, color').eq('is_essential', true),
      supabase
        .from('category_monthly_state')
        .select('category_id')
        .eq('month', toMonthKey(year, month))
        .eq('is_paid', true),
    ]);

  if (prevBalanceRes.error) throw prevBalanceRes.error;
  if (minIncomeRes.error) throw minIncomeRes.error;
  if (settingsRes.error) throw settingsRes.error;
  if (essentialCatsRes.error) throw essentialCatsRes.error;
  if (paidStateRes.error) throw paidStateRes.error;

  const manuallyPaidCategoryIds = new Set<string>();
  for (const row of paidStateRes.data ?? []) {
    if (row.category_id) manuallyPaidCategoryIds.add(row.category_id);
  }

  return computeDashboardMetrics({
    transactions,
    essentialCategories: essentialCatsRes.data ?? [],
    manuallyPaidCategoryIds,
    previousMonthBalance: prevBalanceRes.data ?? 0,
    minMonthlyMainIncome: minIncomeRes.data ?? 0,
    expectedMonthlyIncomeSetting: settingsRes.data?.expected_monthly_income,
    startDate,
    endDate,
    lastMonthStartDate,
    lastMonthEndDate,
    comparisonCutoffDay,
  });
};

export const getYearlySummary = async (
  year: number,
  categorizedOnly: boolean = false
): Promise<{ months: YearlyMonthSummary[] }> => {
  const transactions = await fetchAllPages<YearlyTransactionInput>((from, to) => {
    let query = supabase
      .from('transactions')
      .select('date, amount, ignore_in_reports, categories(is_savings, is_main_income)')
      .gte('date', `${year}-01-01`)
      .lte('date', `${year}-12-31`)
      .order('date', { ascending: true })
      .order('id', { ascending: true })
      .range(from, to);

    if (categorizedOnly) {
      query = query.not('category_id', 'is', null);
    }

    return query as unknown as PageResult<YearlyTransactionInput>;
  });

  return { months: computeYearlySummary(transactions, year) };
};

export const toggleCategoryPaidState = async (
  categoryId: string,
  year: number,
  month: number,
  isPaid: boolean
): Promise<void> => {
  const user = await getAuthenticatedUser();

  const { error } = await supabase.from('category_monthly_state').upsert(
    {
      category_id: categoryId,
      month: toMonthKey(year, month),
      is_paid: isPaid,
      user_id: user.id,
    },
    { onConflict: 'category_id,month,user_id' }
  );

  if (error) throw error;
};
