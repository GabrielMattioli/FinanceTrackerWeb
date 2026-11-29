import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { MonthBar, YearSelector } from '../components/MonthYearSelector';
import { useSettings } from '../hooks/useSettings';
import { clampMonth, parseIntOr } from '../utils/searchParams';
import { useDashboardSummary } from '../hooks/queries/useDashboardQueries';

import StatGrid from '../components/dashboard/StatGrid';
import SafetyMarginCard from '../components/dashboard/SafetyMarginCard';
import FixedExpensesCard from '../components/dashboard/FixedExpensesCard';
import DashboardCharts from '../components/dashboard/DashboardCharts';
import { DashboardSkeleton } from '../components/dashboard/DashboardSkeleton';

export default function DashboardPage() {
  const { baseCurrency } = useSettings();
  const now = new Date();
  // The period lives in the URL (?year=&month=), so reloads and the back button keep it.
  const [searchParams, setSearchParams] = useSearchParams();
  const year = parseIntOr(searchParams.get('year'), now.getFullYear());
  const month = clampMonth(parseIntOr(searchParams.get('month'), now.getMonth() + 1));
  const setPeriod = (nextYear: number, nextMonth: number) =>
    setSearchParams({ year: String(nextYear), month: String(nextMonth) }, { replace: true });
  const [slideClass, setSlideClass] = useState('');
  const timersRef = useRef<number[]>([]);

  const { data, isPending, isError } = useDashboardSummary(year, month);

  useEffect(() => {
    if (isError) {
      toast.error('Erro ao carregar dashboard.');
    }
  }, [isError]);

  useEffect(() => {
    return () => {
      for (const timerId of timersRef.current) {
        window.clearTimeout(timerId);
      }
      timersRef.current = [];
    };
  }, []);

  const clearScheduledAnimations = () => {
    for (const timerId of timersRef.current) {
      window.clearTimeout(timerId);
    }
    timersRef.current = [];
  };

  const handleYearChange = (newYear: number) => {
    clearScheduledAnimations();
    const direction = newYear > year ? 'left' : 'right';
    setSlideClass(`slide-out-${direction}`);
    const t1 = window.setTimeout(() => {
      setPeriod(newYear, month);
      setSlideClass(`slide-in-${direction}`);
      const t2 = window.setTimeout(() => setSlideClass(''), 350);
      timersRef.current.push(t2);
    }, 200);
    timersRef.current.push(t1);
  };

  const handleMonthChange = (newMonth: number | string) => {
    const m = Number(newMonth);
    if (m === month) return;
    clearScheduledAnimations();
    setSlideClass('fade-out');
    const t1 = window.setTimeout(() => {
      setPeriod(year, m);
      setSlideClass('fade-in');
      const t2 = window.setTimeout(() => setSlideClass(''), 300);
      timersRef.current.push(t2);
    }, 150);
    timersRef.current.push(t1);
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Dashboard Financeiro</h2>
          <p>Visão geral das suas finanças</p>
        </div>
        <YearSelector year={year} onYearChange={handleYearChange} />
      </div>

      <div style={{ marginBottom: 24 }}>
        <MonthBar
          year={year}
          month={month}
          onMonthChange={handleMonthChange}
          allowAllMonths={false}
        />
      </div>

      <div className={`dashboard-slide-wrapper ${slideClass}`}>
        {isPending ? (
          <DashboardSkeleton />
        ) : (
          <>
            <StatGrid data={data ?? null} baseCurrency={baseCurrency} year={year} month={month} />
            {year === now.getFullYear() && month === now.getMonth() + 1 && (
              <SafetyMarginCard data={data ?? null} baseCurrency={baseCurrency} />
            )}
            <FixedExpensesCard
              data={data ?? null}
              baseCurrency={baseCurrency}
              year={year}
              month={month}
            />
            <DashboardCharts
              data={data ?? null}
              baseCurrency={baseCurrency}
              year={year}
              month={month}
            />
          </>
        )}
      </div>
    </div>
  );
}
