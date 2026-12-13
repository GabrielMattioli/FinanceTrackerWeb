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
import { useAppRevealed } from '../components/intro/introPhase';

type EnterAnimation = 'left' | 'right' | 'fade';

/**
 * The first time the dashboard shows its numbers after the app opens, it makes an entrance:
 * cards rise in one after another, amounts count up, bars fill and charts draw. Later visits
 * and period changes don't repeat it.
 */
const entrance = { played: false };

const prefersReducedMotion = () =>
  typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export default function DashboardPage() {
  const { baseCurrency } = useSettings();
  const now = new Date();
  // The period lives in the URL (?year=&month=), so reloads and the back button keep it.
  const [searchParams, setSearchParams] = useSearchParams();
  const year = parseIntOr(searchParams.get('year'), now.getFullYear());
  const month = clampMonth(parseIntOr(searchParams.get('month'), now.getMonth() + 1));
  const [enter, setEnter] = useState<EnterAnimation>('fade');
  const [makeEntrance, setMakeEntrance] = useState(() => !entrance.played && !prefersReducedMotion());

  const { data, isPending, isError } = useDashboardSummary(year, month);
  // While the opening intro covers the app, hold the content back so its entrance
  // plays when the intro hands off, not unseen behind it.
  const revealed = useAppRevealed();
  const showContent = revealed && !isPending;

  useEffect(() => {
    if (showContent) entrance.played = true;
  }, [showContent]);

  useEffect(() => {
    if (isError) toast.error('Erro ao carregar dashboard.');
  }, [isError]);

  const setPeriod = (nextYear: number, nextMonth: number, animation: EnterAnimation) => {
    setEnter(animation);
    setMakeEntrance(false);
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
      <div
        key={`${year}-${month}`}
        className={`dashboard-period ${makeEntrance ? 'dash-entrance' : `enter-${enter}`}`}
      >
        {!showContent ? (
          <DashboardSkeleton />
        ) : (
          <>
            <StatGrid
              data={dashboardData}
              baseCurrency={baseCurrency}
              year={year}
              month={month}
              animateEntrance={makeEntrance}
            />
            {isSameMonth(year, month, now) && (
              <SafetyMarginCard data={dashboardData} baseCurrency={baseCurrency} animateEntrance={makeEntrance} />
            )}
            <FixedExpensesCard data={dashboardData} baseCurrency={baseCurrency} year={year} month={month} />
            <DashboardCharts data={dashboardData} baseCurrency={baseCurrency} year={year} month={month} />
          </>
        )}
      </div>
    </div>
  );
}
