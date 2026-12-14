import React, { useState } from 'react';
import type {
  InorganicDailyAggregate,
  InorganicMonthlyAggregate
} from '../../types/inorganic';

interface DailyChartProps {
  monthLabel: string;
  dailyData: InorganicDailyAggregate[];
  avgDailyKg: number;
}

export const InorganicDailyChart: React.FC<DailyChartProps> = ({
  monthLabel,
  dailyData,
  avgDailyKg
}) => {
  const [focusedDate, setFocusedDate] = useState<string | null>(null);

  const maxVal = Math.max(avgDailyKg * 1.25, ...dailyData.map((d) => d.total_weight_kg), 10);
  const avgBottomPct = Math.min(94, Math.max(6, (avgDailyKg / maxVal) * 100));
  const activeDay =
    dailyData.find((d) => d.date === focusedDate) ?? dailyData[dailyData.length - 1] ?? null;

  return (
    <section className="rounded-2xl border border-blueprint bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-blueprint/70 pb-3.5">
        <div>
          <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-forest">
            REKAP HARIAN · {monthLabel.toUpperCase()}
          </span>
          <h2 className="mt-0.5 font-serif text-xl font-semibold text-ink">
            Berat Sampah Anorganik per Hari
          </h2>
          <p className="mt-0.5 text-xs text-ink-muted">
            Garis putus-putus menandai rata-rata harian ({avgDailyKg.toFixed(1)} kg/hari).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 font-mono text-[10px] text-ink-muted">
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#3F6B3A]" /> ≥ Rata-rata
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#7BA074]" /> &lt; Rata-rata
          </span>
        </div>
      </div>

      {dailyData.length === 0 ? (
        <div className="py-12 text-center text-sm text-ink-muted">
          Belum ada catatan berat anorganik pada bulan {monthLabel}.
        </div>
      ) : (
        <>
          <div className="relative mt-5 overflow-x-auto pb-1">
            <div className={`relative h-56 w-full ${dailyData.length > 9 ? 'min-w-[600px]' : ''}`}>
              {/* Horizontal Dashed Average Line */}
              {avgDailyKg > 0 && (
                <div
                  aria-hidden="true"
                  style={{ bottom: `${avgBottomPct}%` }}
                  className="pointer-events-none absolute inset-x-0 z-20 flex items-center justify-end border-t-2 border-dashed border-amber-600/80"
                >
                  <span className="-mt-5 rounded bg-amber-50 px-1.5 py-0.5 font-mono text-[9.5px] font-semibold text-amber-900 ring-1 ring-amber-300">
                    AVG {avgDailyKg.toFixed(1)} kg/hari
                  </span>
                </div>
              )}

              {/* Bars */}
              <div className="relative z-10 flex h-full items-end gap-1.5 pt-6 sm:gap-2">
                {dailyData.map((d) => {
                  const pct = Math.max(6, Math.min(100, (d.total_weight_kg / maxVal) * 100));
                  const aboveAvg = d.total_weight_kg >= avgDailyKg;
                  const isFocused = activeDay?.date === d.date;
                  return (
                    <button
                      key={d.date}
                      type="button"
                      onClick={() => setFocusedDate(d.date)}
                      onMouseEnter={() => setFocusedDate(d.date)}
                      onFocus={() => setFocusedDate(d.date)}
                      aria-pressed={isFocused}
                      aria-label={`${d.shortLabel}: ${d.total_weight_kg.toFixed(1)} kg (${d.entry_count} catatan)`}
                      className={`group flex h-full flex-1 cursor-pointer flex-col items-center justify-end rounded-lg px-0.5 pt-2 transition-colors ${
                        isFocused ? 'bg-forest-mist/90 ring-1 ring-forest/35' : 'hover:bg-canvas'
                      }`}
                    >
                      <span className="mb-1 font-mono text-[10px] font-semibold tabular-nums text-ink">
                        {d.total_weight_kg.toFixed(1)}
                      </span>
                      <div className="flex w-full max-w-[36px] flex-1 items-end">
                        <div
                          style={{
                            height: `${pct}%`,
                            backgroundColor: aboveAvg ? '#3F6B3A' : '#7BA074'
                          }}
                          className="w-full rounded-t-lg transition-all duration-500 ease-out group-hover:opacity-90"
                        />
                      </div>
                      <span className="mt-2 truncate font-mono text-[10px] font-medium text-ink">
                        {d.dayOfMonth}
                      </span>
                      <span className="pb-1 font-mono text-[9px] text-ink-muted">
                        {d.shortLabel.split(' ')[1]}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {activeDay && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-blueprint/80 bg-canvas px-3.5 py-2 font-mono text-xs">
              <span className="font-semibold text-forest-dark">
                {activeDay.shortLabel} ({activeDay.entry_count}× input)
              </span>
              <div className="flex flex-wrap items-center gap-4 tabular-nums">
                <span className="text-ink">
                  Total: <strong>{activeDay.total_weight_kg.toFixed(1)} kg</strong>
                </span>
                <span className="text-ink-muted">
                  vs Rata-rata:{' '}
                  <strong
                    className={
                      activeDay.total_weight_kg >= avgDailyKg ? 'text-forest' : 'text-amber-800'
                    }
                  >
                    {activeDay.total_weight_kg - avgDailyKg >= 0 ? '+' : ''}
                    {(activeDay.total_weight_kg - avgDailyKg).toFixed(1)} kg
                  </strong>
                </span>
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
};

interface MonthlyChartProps {
  monthlyData: InorganicMonthlyAggregate[];
  overallMonthlyAvgKg: number;
  selectedMonthKey: string;
  onSelectMonth: (monthKey: string) => void;
}

export const InorganicMonthlyChart: React.FC<MonthlyChartProps> = ({
  monthlyData,
  overallMonthlyAvgKg,
  selectedMonthKey,
  onSelectMonth
}) => {
  const maxVal = Math.max(
    overallMonthlyAvgKg * 1.25,
    ...monthlyData.map((m) => m.total_weight_kg),
    50
  );
  const avgBottomPct = Math.min(94, Math.max(6, (overallMonthlyAvgKg / maxVal) * 100));

  return (
    <section className="rounded-2xl border border-blueprint bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-blueprint/70 pb-3.5">
        <div>
          <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-forest">
            PERBANDINGAN BULANAN · {monthlyData.length} BULAN TERCATAT
          </span>
          <h2 className="mt-0.5 font-serif text-xl font-semibold text-ink">
            Total &amp; Rata-Rata per Bulan
          </h2>
          <p className="mt-0.5 text-xs text-ink-muted">
            Klik salah satu bulan untuk melihat rincian harian dan rata-rata hariannya.
          </p>
        </div>

        <span className="rounded-lg bg-forest-mist px-2.5 py-1 font-mono text-[10px] font-semibold text-forest">
          AVG {overallMonthlyAvgKg.toFixed(1)} kg/bln
        </span>
      </div>

      {monthlyData.length === 0 ? (
        <div className="py-12 text-center text-sm text-ink-muted">
          Belum ada data bulanan tercatat.
        </div>
      ) : (
        <div className="relative mt-5 overflow-x-auto pb-1">
          <div className={`relative h-56 w-full ${monthlyData.length > 8 ? 'min-w-[560px]' : ''}`}>
            {/* Dashed Monthly Average Guide Line */}
            {overallMonthlyAvgKg > 0 && (
              <div
                aria-hidden="true"
                style={{ bottom: `${avgBottomPct}%` }}
                className="pointer-events-none absolute inset-x-0 z-20 flex items-center justify-end border-t-2 border-dashed border-amber-600/80"
              >
                <span className="-mt-5 rounded bg-amber-50 px-1.5 py-0.5 font-mono text-[9.5px] font-semibold text-amber-900 ring-1 ring-amber-300">
                  AVG {overallMonthlyAvgKg.toFixed(1)} kg/bln
                </span>
              </div>
            )}

            {/* Monthly Bars */}
            <div className="relative z-10 flex h-full items-end gap-2 pt-6 sm:gap-3">
              {monthlyData.map((m) => {
                const isSelected = m.monthKey === selectedMonthKey;
                const pct = Math.max(8, Math.min(100, (m.total_weight_kg / maxVal) * 100));
                return (
                  <button
                    key={m.monthKey}
                    type="button"
                    onClick={() => onSelectMonth(m.monthKey)}
                    aria-pressed={isSelected}
                    aria-label={`${m.fullLabel}: total ${m.total_weight_kg.toFixed(1)} kg, rata-rata ${m.avg_daily_kg.toFixed(1)} kg per hari dari ${m.recorded_days} hari`}
                    className={`group flex h-full flex-1 cursor-pointer flex-col items-center justify-end rounded-lg px-1 pt-2 transition-colors ${
                      isSelected ? 'bg-forest-mist/85 ring-2 ring-forest/40' : 'hover:bg-ivory'
                    }`}
                  >
                    <span className="mb-1 font-mono text-[10px] font-semibold tabular-nums text-ink">
                      {m.total_weight_kg.toFixed(0)}
                    </span>
                    <div className="flex w-full max-w-[44px] flex-1 items-end">
                      <div
                        style={{
                          height: `${pct}%`,
                          backgroundColor: isSelected ? '#18221D' : '#3F6B3A'
                        }}
                        className="w-full rounded-t-lg transition-all duration-500 ease-out group-hover:opacity-90"
                      />
                    </div>
                    <span className="mt-2 truncate font-mono text-[10px] font-semibold text-ink">
                      {m.shortLabel.split(' ')[0]}
                    </span>
                    <span className="pb-1 font-mono text-[9px] tabular-nums text-ink-muted">
                      ~{m.avg_daily_kg.toFixed(1)}/hr
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
