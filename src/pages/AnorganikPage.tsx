import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  Calendar,
  ClipboardEdit,
  Download,
  Lock,
  MapPin,
  Recycle,
  Scale,
  TrendingDown,
  TrendingUp,
  UserCheck
} from 'lucide-react';
import { useAuth } from '../services/authContext';
import {
  formatMonthFullId,
  formatShortDateId,
  getMonthKeyFromDate,
  useInorganic
} from '../services/inorganicContext';
import { INORGANIC_DEFAULT_LOCATION } from '../types/inorganic';
import {
  InorganicDailyChart,
  InorganicMonthlyChart
} from '../components/inorganic/InorganicCharts';

export const AnorganikPage: React.FC<{ embedded?: boolean }> = ({ embedded = false }) => {
  // embedded = shown inside a tab of the Tren page (the Tren page owns <main> and the page padding)
  const Root = embedded ? 'div' : 'main';
  const { user, isAuthenticated } = useAuth();
  const {
    logs,
    monthlyAggregates,
    overallMonthlyAvgKg,
    overallDailyAvgKg,
    todayTotalKg,
    currentMonthKey,
    getDailyForMonth
  } = useInorganic();

  const defaultMonth =
    monthlyAggregates.find((m) => m.monthKey === currentMonthKey)?.monthKey ??
    monthlyAggregates[monthlyAggregates.length - 1]?.monthKey ??
    currentMonthKey;

  const [selectedMonthKey, setSelectedMonthKey] = useState<string>(defaultMonth);

  const activeMonth = useMemo(
    () =>
      monthlyAggregates.find((m) => m.monthKey === selectedMonthKey) ?? {
        monthKey: selectedMonthKey,
        shortLabel: selectedMonthKey,
        fullLabel: formatMonthFullId(selectedMonthKey),
        total_weight_kg: 0,
        recorded_days: 0,
        avg_daily_kg: 0,
        entry_count: 0
      },
    [monthlyAggregates, selectedMonthKey]
  );

  const dailyAggregates = useMemo(
    () => getDailyForMonth(selectedMonthKey),
    [getDailyForMonth, selectedMonthKey]
  );

  const monthLogs = useMemo(
    () => logs.filter((l) => getMonthKeyFromDate(l.recorded_date) === selectedMonthKey),
    [logs, selectedMonthKey]
  );

  const todayDiffFromAvg = todayTotalKg - (activeMonth.avg_daily_kg || overallDailyAvgKg);

  const handleExportCsv = () => {
    const headers = [
      'recorded_date',
      'weight_kg',
      'location_name',
      'recorded_by',
      'notes',
      'created_at'
    ];
    const rows = logs.map((l) =>
      [
        l.recorded_date,
        l.weight_kg.toFixed(2),
        `"${l.location_name}"`,
        `"${l.recorded_by}"`,
        `"${(l.notes ?? '').replace(/"/g, '""')}"`,
        l.created_at
      ].join(',')
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `monitoring-anorganik-kkn-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Root className={embedded ? 'text-ink' : 'min-h-screen bg-[#F2F6F2] pb-16 pt-24 text-ink sm:pt-28'}>
      <div className={embedded ? 'space-y-6' : 'mx-auto max-w-[1380px] space-y-6 px-4 sm:px-6 lg:px-10'}>
        {/* =============================================================== */}
        {/* 1. ECO-TECH HEADER BANNER (0 WebGL — Pure 2D Lightweight!)      */}
        {/* =============================================================== */}
        <section
          aria-label="Ringkasan Monitoring Sampah Anorganik"
          className="relative overflow-hidden rounded-3xl border border-teal-900/15 bg-gradient-to-br from-[#DFECEB] via-[#E9F3F1] to-[#DDEAE3] shadow-[0_12px_36px_rgba(24,34,29,0.06)]"
        >
          <div className="relative z-10 grid grid-cols-1 gap-6 p-5 sm:p-7 lg:grid-cols-12 lg:items-end lg:p-8">
            <div className="lg:col-span-7">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/80 bg-white/80 px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-teal-900 backdrop-blur-md">
                  <Recycle className="h-3.5 w-3.5 text-teal-700" />
                  <span>MONITORING ANORGANIK · INPUT MANUAL PETUGAS</span>
                </span>
                <span className="rounded-full border border-forest/15 bg-forest-mist/85 px-2.5 py-1 font-mono text-[10px] font-medium text-forest">
                  BERAT HARIAN &amp; BULANAN · 0 WEBGL
                </span>
              </div>

              <h1 className="mt-3 font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
                Monitoring Sampah Anorganik
              </h1>
              <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-ink-muted">
                Rekapitulasi <strong className="font-semibold text-ink">total berat (kg)</strong>{' '}
                sampah anorganik yang dicatat petugas lapangan, dihitung otomatis menjadi{' '}
                <strong className="font-semibold text-ink">rata-rata harian</strong> dan{' '}
                <strong className="font-semibold text-ink">rata-rata bulanan</strong>.
              </p>

              <div className="mt-4 inline-flex items-center gap-2 rounded-xl border border-white/85 bg-white/80 px-3.5 py-2 font-mono text-xs text-ink shadow-sm backdrop-blur-md">
                <MapPin className="h-3.5 w-3.5 text-teal-700" />
                <span>{INORGANIC_DEFAULT_LOCATION}</span>
              </div>
            </div>

            {/* Right Month Switcher & Export Box */}
            <div className="lg:col-span-5 lg:flex lg:justify-end">
              <div className="w-full max-w-md rounded-2xl border border-white/85 bg-white/85 p-4 shadow-sm backdrop-blur-xl">
                <div className="flex items-center justify-between gap-2 border-b border-forest/10 pb-3">
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                      PERIODE AKTIF
                    </p>
                    <p className="mt-0.5 font-serif text-xl font-semibold text-ink">
                      {activeMonth.fullLabel}
                    </p>
                  </div>
                  <Calendar className="h-5 w-5 text-teal-700" />
                </div>

                {/* Month quick selector pills */}
                <div className="mt-3 flex flex-wrap gap-1.5" role="group" aria-label="Pilih bulan">
                  {monthlyAggregates.map((m) => {
                    const active = m.monthKey === selectedMonthKey;
                    return (
                      <button
                        key={m.monthKey}
                        type="button"
                        onClick={() => setSelectedMonthKey(m.monthKey)}
                        className={`min-h-[34px] cursor-pointer rounded-lg border px-2.5 py-1 font-mono text-[11px] transition-colors ${
                          active
                            ? 'border-teal-800 bg-teal-800 font-semibold text-white'
                            : 'border-blueprint bg-white text-ink-muted hover:border-teal-700/50 hover:text-ink'
                        }`}
                      >
                        {m.shortLabel}
                      </button>
                    );
                  })}
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleExportCsv}
                    className="flex min-h-[40px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-forest-deep px-3 py-1.5 font-mono text-[11px] font-medium text-white transition-colors hover:bg-forest"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Unduh CSV Anorganik</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* =============================================================== */}
        {/* 2. FOUR SOLID WHITE KPI CARDS (Daily & Monthly Averages!)       */}
        {/* =============================================================== */}
        <section
          aria-label="Ringkasan berat harian dan bulanan anorganik"
          className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4"
        >
          {/* KPI 1: Today's Weight */}
          <article className="flex items-start justify-between rounded-2xl border border-blueprint bg-white p-5 shadow-sm">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                BERAT HARI INI
              </p>
              <p className="mt-1.5 font-serif text-3xl font-semibold tabular-nums text-ink">
                {todayTotalKg.toFixed(1)}{' '}
                <span className="font-mono text-xs font-normal text-ink-muted">kg</span>
              </p>
              <p
                className={`mt-1.5 inline-flex items-center gap-1 font-mono text-[11px] ${
                  todayDiffFromAvg >= 0 ? 'text-teal-800' : 'text-amber-800'
                }`}
              >
                {todayDiffFromAvg >= 0 ? (
                  <TrendingUp className="h-3.5 w-3.5" />
                ) : (
                  <TrendingDown className="h-3.5 w-3.5" />
                )}
                <span>
                  {todayDiffFromAvg >= 0 ? '+' : ''}
                  {todayDiffFromAvg.toFixed(1)} kg vs rata-rata
                </span>
              </p>
            </div>
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-800">
              <Scale className="h-5 w-5" />
            </div>
          </article>

          {/* KPI 2: Daily Average (Selected Month) */}
          <article className="flex items-start justify-between rounded-2xl border border-blueprint bg-white p-5 shadow-sm">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                RATA-RATA PER HARI
              </p>
              <p className="mt-1.5 font-serif text-3xl font-semibold tabular-nums text-teal-900">
                {activeMonth.avg_daily_kg.toFixed(1)}{' '}
                <span className="font-mono text-xs font-normal text-ink-muted">kg/hari</span>
              </p>
              <p className="mt-1.5 font-mono text-[11px] text-ink-muted">
                Dari {activeMonth.recorded_days} hari tercatat ({activeMonth.shortLabel})
              </p>
            </div>
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-forest-mist text-forest">
              <BarChart3 className="h-5 w-5" />
            </div>
          </article>

          {/* KPI 3: Selected Month Total */}
          <article className="flex items-start justify-between rounded-2xl border border-blueprint bg-white p-5 shadow-sm">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                TOTAL {activeMonth.shortLabel.toUpperCase()}
              </p>
              <p className="mt-1.5 font-serif text-3xl font-semibold tabular-nums text-ink">
                {activeMonth.total_weight_kg.toFixed(1)}{' '}
                <span className="font-mono text-xs font-normal text-ink-muted">kg</span>
              </p>
              <p className="mt-1.5 font-mono text-[11px] text-forest">
                {activeMonth.entry_count} catatan timbangan petugas
              </p>
            </div>
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <Calendar className="h-5 w-5" />
            </div>
          </article>

          {/* KPI 4: Overall Monthly Average */}
          <article className="flex items-start justify-between rounded-2xl border border-blueprint bg-white p-5 shadow-sm">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                RATA-RATA PER BULAN
              </p>
              <p className="mt-1.5 font-serif text-3xl font-semibold tabular-nums text-forest">
                {overallMonthlyAvgKg.toFixed(1)}{' '}
                <span className="font-mono text-xs font-normal text-ink-muted">kg/bln</span>
              </p>
              <p className="mt-1.5 font-mono text-[11px] text-ink-muted">
                Lintas {monthlyAggregates.length} bulan · avg global {overallDailyAvgKg.toFixed(1)}/hr
              </p>
            </div>
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-800">
              <Recycle className="h-5 w-5" />
            </div>
          </article>
        </section>

        {/* =============================================================== */}
        {/* 3. INTERACTIVE DAILY & MONTHLY CHARTS (Pure 2D SVG)             */}
        {/* =============================================================== */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <InorganicDailyChart
            monthLabel={activeMonth.fullLabel}
            dailyData={dailyAggregates}
            avgDailyKg={activeMonth.avg_daily_kg}
          />
          <InorganicMonthlyChart
            monthlyData={monthlyAggregates}
            overallMonthlyAvgKg={overallMonthlyAvgKg}
            selectedMonthKey={selectedMonthKey}
            onSelectMonth={setSelectedMonthKey}
          />
        </div>

        {/* =============================================================== */}
        {/* 4. DAILY LOG TABLE FOR SELECTED MONTH                           */}
        {/* =============================================================== */}
        <section
          aria-labelledby="tabel-anorganik-heading"
          className="rounded-2xl border border-blueprint bg-white p-5 shadow-sm sm:p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-blueprint pb-4">
            <div>
              <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-teal-800">
                RIWAYAT PENIMBANGAN · {activeMonth.fullLabel.toUpperCase()}
              </span>
              <h2
                id="tabel-anorganik-heading"
                className="mt-0.5 font-serif text-xl font-semibold text-ink"
              >
                Catatan Harian Sampah Anorganik
              </h2>
            </div>
            <span className="rounded-lg bg-canvas px-3 py-1 font-mono text-xs text-ink-muted ring-1 ring-blueprint">
              {monthLogs.length} catatan ditampilkan
            </span>
          </div>

          {monthLogs.length === 0 ? (
            <p className="py-10 text-center text-sm text-ink-muted">
              Belum ada pencatatan anorganik di bulan {activeMonth.fullLabel}.
            </p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[640px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-blueprint font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                    <th className="py-2.5 pr-4">Tanggal</th>
                    <th className="py-2.5 pr-4">Berat (kg)</th>
                    <th className="py-2.5 pr-4">Vs Rata-Rata Harian</th>
                    <th className="py-2.5 pr-4">Petugas</th>
                    <th className="py-2.5">Catatan Lapangan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-blueprint/60">
                  {monthLogs.map((entry) => {
                    const diff = entry.weight_kg - activeMonth.avg_daily_kg;
                    const above = diff >= 0;
                    return (
                      <tr key={entry.id} className="transition-colors hover:bg-canvas/70">
                        <td className="whitespace-nowrap py-3 pr-4 font-mono text-xs font-semibold text-ink">
                          {formatShortDateId(entry.recorded_date)}{' '}
                          <span className="font-normal text-ink-subtle">
                            ({entry.recorded_date})
                          </span>
                        </td>
                        <td className="whitespace-nowrap py-3 pr-4 font-mono text-sm font-semibold tabular-nums text-teal-900">
                          {entry.weight_kg.toFixed(1)} kg
                        </td>
                        <td className="whitespace-nowrap py-3 pr-4">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-mono text-[10.5px] font-semibold tabular-nums ${
                              above
                                ? 'border-teal-200 bg-teal-50 text-teal-900'
                                : 'border-amber-200 bg-amber-50 text-amber-900'
                            }`}
                          >
                            {above ? (
                              <TrendingUp className="h-3 w-3" />
                            ) : (
                              <TrendingDown className="h-3 w-3" />
                            )}
                            {above ? '+' : ''}
                            {diff.toFixed(1)} kg
                          </span>
                        </td>
                        <td className="whitespace-nowrap py-3 pr-4">
                          <span className="inline-flex items-center gap-1.5 font-mono text-xs text-ink">
                            <UserCheck className="h-3.5 w-3.5 text-forest" />
                            {entry.recorded_by}
                          </span>
                        </td>
                        <td className="py-3 text-xs text-ink-muted">
                          {entry.notes ?? '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* =============================================================== */}
        {/* 5. PORTAL INPUT PETUGAS (Public View Stays Strictly Read-Only)  */}
        {/* =============================================================== */}
        <section
          aria-label="Portal input manual sampah anorganik untuk admin dan petugas"
          className="rounded-2xl border border-blueprint bg-white p-5 shadow-sm sm:p-6"
        >
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-teal-800">
                <Lock className="h-3 w-3" />
                <span>MONITORING PUBLIK (READ-ONLY) · INPUT KHUSUS PETUGAS</span>
              </span>
              <h2 className="mt-1.5 font-serif text-xl font-semibold text-ink">
                Ingin mencatat penimbangan sampah anorganik hari ini?
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                Halaman ini terbuka bagi masyarakat umum untuk melihat rekap berat harian dan
                rata-rata bulanan. Penambahan data penimbangan anorganik dilakukan melalui panel{' '}
                <strong className="font-semibold text-ink">Admin &amp; Petugas</strong>.
              </p>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2.5">
              {isAuthenticated && user ? (
                <Link
                  to="/petugas?tab=anorganik"
                  className="flex min-h-[44px] items-center gap-2 rounded-xl bg-forest-deep px-5 py-2.5 font-mono text-xs font-medium tracking-[0.12em] text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-forest"
                >
                  <ClipboardEdit className="h-4 w-4 text-forest-tint" />
                  <span>INPUT ANORGANIK ({user.role.toUpperCase()})</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              ) : (
                <Link
                  to="/login"
                  state={{ from: '/petugas?tab=anorganik' }}
                  className="flex min-h-[44px] items-center gap-2 rounded-xl bg-forest-deep px-5 py-2.5 font-mono text-xs font-medium tracking-[0.12em] text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-forest"
                >
                  <Lock className="h-3.5 w-3.5 text-forest-tint" />
                  <span>LOGIN ADMIN / PETUGAS</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              )}
            </div>
          </div>
        </section>

        {/* Footer */}
        <footer className="flex flex-col items-start justify-between gap-3 border-t border-blueprint pt-6 font-mono text-xs text-ink-muted sm:flex-row sm:items-center">
          <span>
            Komposter Pintar KKN · Monitoring Sampah Anorganik (Berat Harian &amp; Rata-Rata
            Bulanan)
          </span>
          <div className="flex flex-wrap items-center gap-5">
            <Link to="/" className="inline-flex items-center gap-1 transition-colors hover:text-forest">
              <span>Beranda 3D</span>
              <ArrowRight className="h-3 w-3" />
            </Link>
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-1 transition-colors hover:text-forest"
            >
              <span>Dashboard Organik</span>
              <ArrowRight className="h-3 w-3" />
            </Link>
            <Link
              to="/petugas?tab=anorganik"
              className="inline-flex items-center gap-1 transition-colors hover:text-forest"
            >
              <span>Input Petugas</span>
              <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
        </footer>
      </div>
    </Root>
  );
};
