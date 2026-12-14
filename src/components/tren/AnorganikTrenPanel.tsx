import React, { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useInorganic } from '../../services/inorganicContext';
import { InorganicDailyChart, InorganicMonthlyChart } from '../inorganic/InorganicCharts';

const chip = (active: boolean) =>
  `min-h-[36px] cursor-pointer rounded-full border px-3.5 py-1.5 font-sans text-xs font-medium transition-colors ${
    active ? 'border-forest bg-forest text-white shadow-sm' : 'border-forest/15 bg-white text-ink-muted hover:bg-forest-mist hover:text-ink'
  }`;

/** Anorganik tab of the Tren page: graphs only (daily weight of one month + monthly overview).
 *  The daily log table, KPIs and petugas portal stay on the Anorganik page. */
export const AnorganikTrenPanel: React.FC = () => {
  const { monthlyAggregates, overallMonthlyAvgKg, currentMonthKey, getDailyForMonth } = useInorganic();
  const [params, setParams] = useSearchParams();

  const defaultMonth =
    monthlyAggregates.find((m) => m.monthKey === currentMonthKey)?.monthKey ??
    monthlyAggregates[monthlyAggregates.length - 1]?.monthKey ??
    currentMonthKey;
  const wanted = params.get('bulan');
  const monthKey = monthlyAggregates.some((m) => m.monthKey === wanted) ? (wanted as string) : defaultMonth;

  const setMonth = (key: string) => {
    const next = new URLSearchParams(params);
    if (key === defaultMonth) next.delete('bulan');
    else next.set('bulan', key);
    setParams(next, { replace: true });
  };

  const active = useMemo(() => monthlyAggregates.find((m) => m.monthKey === monthKey), [monthlyAggregates, monthKey]);
  const daily = useMemo(() => getDailyForMonth(monthKey), [getDailyForMonth, monthKey]);

  return (
    <div className="space-y-5 text-ink">
      <header>
        <h2 className="font-serif text-2xl font-semibold tracking-tight text-ink">
          Tren berat sampah <span className="italic font-normal text-forest">anorganik</span>
        </h2>
        <p className="mt-1.5 max-w-[68ch] text-sm leading-relaxed text-ink-muted">
          Grafik berat harian pada satu bulan dan perbandingan antarbulan. Catatan harian, rata-rata dan ekspor ada di halaman{' '}
          <b className="font-semibold text-ink">Anorganik</b>.
        </p>
      </header>

      <section aria-label="Filter grafik anorganik" className="rounded-2xl border border-blueprint bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Pilih bulan">
          <span className="mr-1 font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted">Bulan</span>
          {monthlyAggregates.map((m) => (
            <button key={m.monthKey} type="button" aria-pressed={m.monthKey === monthKey} className={chip(m.monthKey === monthKey)} onClick={() => setMonth(m.monthKey)}>
              {m.shortLabel}
            </button>
          ))}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <InorganicDailyChart monthLabel={active?.fullLabel ?? monthKey} dailyData={daily} avgDailyKg={active?.avg_daily_kg ?? 0} />
        <InorganicMonthlyChart
          monthlyData={monthlyAggregates}
          overallMonthlyAvgKg={overallMonthlyAvgKg}
          selectedMonthKey={monthKey}
          onSelectMonth={setMonth}
        />
      </div>
    </div>
  );
};
