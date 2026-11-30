import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { MonthBar, YearSelector } from '../components/MonthYearSelector';
import { useSettings } from '../hooks/useSettings';
import { clampMonth, parseIntOr } from '../utils/searchParams';
import { isSameMonth } from '../utils/date';
import { useDashboardSummary } from '../hooks/queries/useDashboardQueries';

import StatGrid from '../components/dashboard/StatGrid';
import SafetyMarginCard from '../components/dashboard/SafetyMarginCard';
import FixedExpensesCard from '../components/dashboard/FixedExpensesCard';
import DashboardCharts from '../components/dashboard/DashboardCharts';
import { DashboardSkeleton } from '../components/dashboard/DashboardSkeleton';

type EnterAnimation = 'left' | 'right' | 'fade';

export default function DashboardPage() {
  const { baseCurrency } = useSettings();
  const now = new Date();
  // The period lives in the URL (?year=&month=), so reloads and the back button keep it.
  const [searchParams, setSearchParams] = useSearchParams();
  const year = parseIntOr(searchParams.get('year'), now.getFullYear());
  const month = clampMonth(parseIntOr(searchParams.get('month'), now.getMonth() + 1));
  const [enter, setEnter] = useState<EnterAnimation>('fade');

  const { data, isPending, isError } = useDashboardSummary(year, month);

  useEffect(() => {
    if (isError) toast.error('Erro ao carregar dashboard.');
  }, [isError]);

  const setPeriod = (nextYear: number, nextMonth: number, animation: EnterAnimation) => {
    setEnter(animation);
    setSearchParams({ year: String(nextYear), month: String(nextMonth) }, { replace: true });
  };

  const handleYearChange = (newYear: number) => setPeriod(newYear, month, newYear > year ? 'left' : 'right');

  const handleMonthChange = (newMonth: number | string) => {
    const m = Number(newMonth);
    if (m !== month) setPeriod(year, m, 'fade');
  };

  const dashboardData = data ?? null;

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Dashboard Financeiro</h2>
          <p>Visão geral das suas finanças</p>
        </div>
        <YearSelector year={year} onYearChange={handleYearChange} />
      </div>

      <div className="month-bar-wrapper">
        <MonthBar year={year} month={month} onMonthChange={handleMonthChange} allowAllMonths={false} />
      </div>

      {/* Re-keyed per period so the enter animation runs once on every change. */}
      <div key={`${year}-${month}`} className={`dashboard-period enter-${enter}`}>
        {isPending ? (
          <DashboardSkeleton />
        ) : (
          <>
            <StatGrid data={dashboardData} baseCurrency={baseCurrency} year={year} month={month} />
            {isSameMonth(year, month, now) && <SafetyMarginCard data={dashboardData} baseCurrency={baseCurrency} />}
            <FixedExpensesCard data={dashboardData} baseCurrency={baseCurrency} year={year} month={month} />
            <DashboardCharts data={dashboardData} baseCurrency={baseCurrency} year={year} month={month} />
          </>
        )}
      </div>
    </div>
  );
}
