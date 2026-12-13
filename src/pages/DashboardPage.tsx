import React, { useCallback, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpDown,
  Box,
  CheckCircle2,
  ClipboardEdit,
  Download,
  Home,
  Lock,
  Pause,
  Play,
  Scale,
  Search,
  Wifi
} from 'lucide-react';
import { useAuth } from '../services/authContext';
import { useTelemetry } from '../services/telemetryContext';
import type { CapacityStatus, DeviceSourceType } from '../types/telemetry';
import { DeviceCard } from '../components/dashboard/DeviceCard';
import { RelativeTime } from '../components/dashboard/RelativeTime';
import { useNow } from '../hooks/useNow';
import { formatTimeWib, isDeviceStale } from '../utils/deviceFormat';
import { BannerImage } from '../components/layout/BannerImage';
import { CapacityComparisonChart, DeviceTrendChart } from '../components/dashboard/DashboardCharts';

type SourceFilter = 'all' | DeviceSourceType;
type StatusFilter = 'all' | CapacityStatus | 'perhatian' | 'offline';
type SortKey = 'default' | 'penuh' | 'berat' | 'terbaru';

const SOURCE_VALUES: readonly SourceFilter[] = ['all', 'tempat_penampungan', 'lingkungan_warga'];
const STATUS_VALUES: readonly StatusFilter[] = [
  'all',
  'perhatian',
  'tersedia',
  'hampir_penuh',
  'penuh',
  'kosong',
  'offline'
];
const SORT_OPTIONS: ReadonlyArray<{ id: SortKey; label: string }> = [
  { id: 'default', label: 'Urutan bilik' },
  { id: 'penuh', label: 'Paling penuh' },
  { id: 'berat', label: 'Paling berat' },
  { id: 'terbaru', label: 'Terbaru diperbarui' }
];
const SORT_VALUES: readonly SortKey[] = SORT_OPTIONS.map((o) => o.id);

/** Reads an allowed value from the URL, falling back when it is missing or invalid. */
function pick<T extends string>(value: string | null, allowed: readonly T[], fallback: T): T {
  return value !== null && (allowed as readonly string[]).includes(value) ? (value as T) : fallback;
}

type FilterPatch = Partial<{ sumber: SourceFilter; status: StatusFilter; q: string; urut: SortKey }>;
const FILTER_DEFAULTS: Record<keyof FilterPatch, string> = {
  sumber: 'all',
  status: 'all',
  q: '',
  urut: 'default'
};

export const DashboardPage: React.FC = () => {
  const { user, isAuthenticated } = useAuth();
  const { devices, penampunganBays, wargaPoints, isRunning, lastUpdated, toggleRunning } =
    useTelemetry();

  // Filters live in the URL (?sumber=&status=&q=&urut=) so a filtered view can be shared.
  const [searchParams, setSearchParams] = useSearchParams();
  const sourceFilter = pick(searchParams.get('sumber'), SOURCE_VALUES, 'all');
  const statusFilter = pick(searchParams.get('status'), STATUS_VALUES, 'all');
  const sortKey = pick(searchParams.get('urut'), SORT_VALUES, 'default');
  const searchQuery = searchParams.get('q') ?? '';

  const updateFilters = useCallback(
    (patch: FilterPatch) => {
      const next = new URLSearchParams(searchParams);
      (Object.keys(patch) as Array<keyof FilterPatch>).forEach((key) => {
        const value = patch[key] ?? '';
        if (value === FILTER_DEFAULTS[key]) next.delete(key);
        else next.set(key, value);
      });
      setSearchParams(next, { replace: true });
    },
    [searchParams, setSearchParams]
  );
  const resetFilters = () => updateFilters({ sumber: 'all', status: 'all', q: '', urut: 'default' });
  const hasActiveFilters =
    sourceFilter !== 'all' || statusFilter !== 'all' || searchQuery.trim() !== '' || sortKey !== 'default';
  const [selectedCode, setSelectedCode] = useState<string>('TMP-BILIK-02');
  // Coarse clock (10 s) only for the "offline / stale" filter; per-card clocks live in their own components.
  const nowCoarse = useNow(10000);
  // Developer-only extras (job codes) appear with /dashboard?dev=1
  const isDev = searchParams.has('dev');

  // Aggregate KPI statistics across all 9 monitored organic points
  const stats = useMemo(() => {
    const totalWeight = devices.reduce((sum, d) => sum + d.weight_kg, 0);
    const activeNonEmpty = devices.filter((d) => d.capacity_status !== 'kosong');
    const avgCapacity =
      activeNonEmpty.reduce((sum, d) => sum + d.capacity_percent, 0) /
      Math.max(1, activeNonEmpty.length);
    const onlineCount = devices.filter((d) => d.online).length;

    const penampunganWeight = penampunganBays.reduce((sum, d) => sum + d.weight_kg, 0);
    const penampunganAvg =
      penampunganBays.reduce((sum, d) => sum + d.capacity_percent, 0) /
      Math.max(1, penampunganBays.length);

    const wargaWeight = wargaPoints.reduce((sum, d) => sum + d.weight_kg, 0);
    const wargaAvg =
      wargaPoints.reduce((sum, d) => sum + d.capacity_percent, 0) / Math.max(1, wargaPoints.length);

    const tersediaCount = devices.filter((d) => d.capacity_status === 'tersedia').length;
    const attentionCount = devices.filter(
      (d) => d.capacity_status === 'hampir_penuh' || d.capacity_status === 'penuh'
    ).length;

    return {
      totalWeight,
      avgCapacity,
      onlineCount,
      penampunganWeight,
      penampunganAvg,
      wargaWeight,
      wargaAvg,
      tersediaCount,
      attentionCount
    };
  }, [devices, penampunganBays, wargaPoints]);

  const staleCount = useMemo(
    () => devices.filter((d) => isDeviceStale(d, nowCoarse)).length,
    [devices, nowCoarse]
  );

  const filteredDevices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const result = devices.filter((d) => {
      if (sourceFilter !== 'all' && d.source_type !== sourceFilter) return false;
      if (statusFilter === 'perhatian') {
        if (d.capacity_status !== 'hampir_penuh' && d.capacity_status !== 'penuh') return false;
      } else if (statusFilter === 'offline') {
        if (!isDeviceStale(d, nowCoarse)) return false;
      } else if (statusFilter !== 'all' && d.capacity_status !== statusFilter) {
        return false;
      }
      if (
        q &&
        !d.name.toLowerCase().includes(q) &&
        !d.device_code.toLowerCase().includes(q) &&
        !d.location_detail.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });

    if (sortKey === 'penuh') result.sort((x, y) => y.capacity_percent - x.capacity_percent);
    else if (sortKey === 'berat') result.sort((x, y) => y.weight_kg - x.weight_kg);
    else if (sortKey === 'terbaru') {
      result.sort((x, y) => new Date(y.recorded_at).getTime() - new Date(x.recorded_at).getTime());
    }
    return result;
  }, [devices, sourceFilter, statusFilter, searchQuery, sortKey, nowCoarse]);

  const handleSelectDevice = useCallback((code: string) => setSelectedCode(code), []);

  const selectedDevice = useMemo(
    () => devices.find((d) => d.device_code === selectedCode) ?? devices[0],
    [devices, selectedCode]
  );

  const handleExportCsv = () => {
    const headers = [
      'device_code',
      'name',
      'source_type',
      'location_detail',
      'weight_kg',
      'height_cm',
      'max_height_cm',
      'capacity_percent',
      'status',
      'input_source',
      'recorded_by',
      'recorded_at'
    ];
    const rows = devices.map((d) =>
      [
        d.device_code,
        `"${d.name}"`,
        d.source_type,
        `"${d.location_detail}"`,
        d.weight_kg.toFixed(2),
        d.height_cm.toFixed(2),
        d.max_height_cm,
        d.capacity_percent.toFixed(1),
        d.capacity_status,
        d.input_source,
        `"${d.last_recorded_by ?? ''}"`,
        d.recorded_at
      ].join(',')
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `monitoring-organik-kkn-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <main className="min-h-screen bg-[#F2F6F2] pb-16 pt-24 text-ink sm:pt-28">
      <div className="mx-auto max-w-[1380px] space-y-6 px-4 sm:px-6 lg:px-10">
        {/* =============================================================== */}
        {/* 1. STYLE #1 ECO-TECH BANNER (0 WebGL — Lightweight Isometric!)  */}
        {/* =============================================================== */}
        <section
          aria-label="Ringkasan Monitoring Sampah Organik"
          className="relative overflow-hidden rounded-3xl border border-forest/15 bg-gradient-to-br from-[#E2ECE2] via-[#EBF2EB] to-[#DCE8DF] shadow-[0_12px_36px_rgba(24,34,29,0.06)]"
        >
          {/* Isometric 6-chamber composter diorama image (lightweight static asset) */}
          <div className="pointer-events-none absolute inset-y-0 right-0 hidden w-[52%] lg:block">
            <BannerImage
              alt="Ilustrasi isometrik bak komposter organik 6 bilik"
              className="h-full w-full object-cover object-center opacity-95"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#E4EDE4] via-[#E4EDE4]/40 to-transparent" />
          </div>

          <div className="relative z-10 grid grid-cols-1 gap-6 p-5 sm:p-7 lg:grid-cols-12 lg:items-end lg:p-8">
            {/* Left Heading + 2 Floating Light Glassmorphism KPI Cards (Style #1 Signature!) */}
            <div className="lg:col-span-7">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/80 bg-white/75 px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-forest backdrop-blur-md">
                  <span
                    className={`h-2 w-2 rounded-full ${isRunning ? 'bg-forest-leaf' : 'bg-ink-subtle'}`}
                  />
                  {isRunning ? 'DATA SIMULASI · LANGSUNG' : 'DATA SIMULASI · DIJEDA'}
                </span>
                {isDev && (
                  <span className="rounded-full border border-forest/15 bg-forest-mist/80 px-2.5 py-1 font-mono text-[10px] font-medium text-forest">
                    JOB 4.02 · 0 WEBGL RINGAN
                  </span>
                )}
              </div>

              <h1 className="mt-3 font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
                Monitoring Sampah Organik
              </h1>
              <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-ink-muted lg:max-w-md">
                Pantau berat, ketinggian isi, dan status kapasitas di{' '}
                <strong className="font-semibold text-ink">6 Bilik Tempat Penampungan</strong> serta{' '}
                <strong className="font-semibold text-ink">3 Titik Lingkungan Warga</strong> secara
                berkala.
              </p>

              {/* Mobile preview of the isometric banner */}
              <div className="mt-4 overflow-hidden rounded-2xl border border-white/80 bg-[#E6EFE6] lg:hidden">
                <BannerImage
                  alt="Ilustrasi isometrik bak komposter organik 6 bilik"
                  className="h-44 w-full object-cover object-center sm:h-52"
                />
              </div>

              {/* 2 Frosted Glass Cards over Banner (Style #1) */}
              <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-white/85 bg-white/76 p-4 shadow-sm backdrop-blur-lg">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-ink-muted">
                      Total Berat Terkumpul
                    </span>
                    <Scale className="h-4 w-4 text-forest" />
                  </div>
                  <div className="mt-2 flex items-baseline gap-1.5">
                    <span className="font-serif text-3xl font-semibold tabular-nums text-ink">
                      {stats.totalWeight.toFixed(1)}
                    </span>
                    <span className="font-mono text-xs font-medium text-ink-muted">kg</span>
                  </div>
                  <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-forest-deep/10">
                    <div
                      style={{ width: `${Math.min(100, (stats.totalWeight / 735) * 100)}%` }}
                      className="h-full rounded-full bg-gradient-to-r from-forest to-forest-leaf transition-all duration-500"
                    />
                  </div>
                </div>

                <div className="rounded-2xl border border-white/85 bg-white/76 p-4 shadow-sm backdrop-blur-lg">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-ink-muted">
                      Rata-Rata Kapasitas Terisi
                    </span>
                    <span className="font-mono text-[10px] font-semibold text-forest">
                      {stats.attentionCount > 0 ? `${stats.attentionCount} PERLU CEK` : 'AMAN'}
                    </span>
                  </div>
                  <div className="mt-2 flex items-baseline gap-2">
                    <span className="font-serif text-3xl font-semibold tabular-nums text-ink">
                      {Math.round(stats.avgCapacity)}%
                    </span>
                    <span className="font-mono text-[11px] text-ink-muted">dari 8 titik aktif</span>
                  </div>
                  <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-forest-deep/10">
                    <div
                      style={{ width: `${Math.min(100, stats.avgCapacity)}%` }}
                      className={`h-full rounded-full transition-all duration-500 ${
                        stats.avgCapacity >= 85
                          ? 'bg-red-600'
                          : stats.avgCapacity >= 65
                            ? 'bg-amber-500'
                            : 'bg-forest-leaf'
                      }`}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Right Floating Frosted Glass Status & Export Box (Style #1) */}
            <div className="lg:col-span-5 lg:flex lg:justify-end">
              <div className="w-full max-w-sm rounded-2xl border border-white/85 bg-white/80 p-4 shadow-sm backdrop-blur-xl">
                <div className="grid grid-cols-2 gap-3 border-b border-forest/10 pb-3">
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                      PERANGKAT AKTIF
                    </p>
                    <p className="mt-1 flex items-center gap-1.5 font-serif text-2xl font-semibold tabular-nums text-ink">
                      <Wifi className="h-4 w-4 text-emerald-600" />
                      {stats.onlineCount}/{devices.length}
                    </p>
                  </div>
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                      PEMBARUAN WIB
                    </p>
                    <p className="mt-1 font-mono text-base font-semibold tabular-nums text-ink">
                      {formatTimeWib(lastUpdated.toISOString())}
                    </p>
                    <p className="font-mono text-[10px] text-forest">
                      <RelativeTime iso={lastUpdated.toISOString()} />
                    </p>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={toggleRunning}
                    className="flex min-h-[40px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-forest/20 bg-white px-3 py-1.5 font-mono text-[11px] font-medium text-ink transition-colors hover:border-forest hover:bg-forest-mist"
                  >
                    {isRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                    <span>{isRunning ? 'Jeda Live' : 'Lanjutkan'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleExportCsv}
                    className="flex min-h-[40px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-forest-deep px-3 py-1.5 font-mono text-[11px] font-medium text-white transition-colors hover:bg-forest"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Unduh CSV</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* =============================================================== */}
        {/* 2. FOUR SOLID WHITE KPI SUMMARY CARDS (High Contrast >= 4.5:1)  */}
        {/* =============================================================== */}
        <section aria-label="Ringkasan per sumber lokasi" className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          <button
            type="button"
            onClick={() => {
              updateFilters({ sumber: 'tempat_penampungan', status: 'all' });
            }}
            className="flex cursor-pointer items-center justify-between rounded-2xl border border-blueprint bg-white p-4 text-left shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-forest/50"
          >
            <div>
              <p className="font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                TEMPAT PENAMPUNGAN (6 BILIK)
              </p>
              <p className="mt-1 font-serif text-2xl font-semibold tabular-nums text-ink">
                {stats.penampunganWeight.toFixed(1)}{' '}
                <span className="font-mono text-xs font-normal text-ink-muted">kg</span>
              </p>
              <p className="mt-0.5 font-mono text-[11px] text-forest">
                Rata-rata isi {Math.round(stats.penampunganAvg)}%
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-forest-mist text-forest">
              <Box className="h-5 w-5" />
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              updateFilters({ sumber: 'lingkungan_warga', status: 'all' });
            }}
            className="flex cursor-pointer items-center justify-between rounded-2xl border border-blueprint bg-white p-4 text-left shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-sky-600/50"
          >
            <div>
              <p className="font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                LINGKUNGAN WARGA (3 TITIK)
              </p>
              <p className="mt-1 font-serif text-2xl font-semibold tabular-nums text-ink">
                {stats.wargaWeight.toFixed(1)}{' '}
                <span className="font-mono text-xs font-normal text-ink-muted">kg</span>
              </p>
              <p className="mt-0.5 font-mono text-[11px] text-sky-800">
                Rata-rata isi {Math.round(stats.wargaAvg)}%
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
              <Home className="h-5 w-5" />
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              updateFilters({ sumber: 'all', status: 'tersedia' });
            }}
            className="flex cursor-pointer items-center justify-between rounded-2xl border border-blueprint bg-white p-4 text-left shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-600/50"
          >
            <div>
              <p className="font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                STATUS TERSEDIA (&lt; 65%)
              </p>
              <p className="mt-1 font-serif text-2xl font-semibold tabular-nums text-ink">
                {stats.tersediaCount}{' '}
                <span className="font-mono text-xs font-normal text-ink-muted">titik</span>
              </p>
              <p className="mt-0.5 font-mono text-[11px] text-emerald-700">
                Siap menampung sampah baru
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <CheckCircle2 className="h-5 w-5" />
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              updateFilters({ sumber: 'all', status: 'perhatian' });
            }}
            className="flex cursor-pointer items-center justify-between rounded-2xl border border-blueprint bg-white p-4 text-left shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-amber-600/50"
          >
            <div>
              <p className="font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                PERLU PERHATIAN (≥ 65%)
              </p>
              <p className="mt-1 font-serif text-2xl font-semibold tabular-nums text-ink">
                {stats.attentionCount}{' '}
                <span className="font-mono text-xs font-normal text-ink-muted">titik</span>
              </p>
              <p className="mt-0.5 font-mono text-[11px] text-amber-800">
                Hampir penuh / perlu dikosongkan
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
              <AlertTriangle className="h-5 w-5" />
            </div>
          </button>
        </section>

        {/* =============================================================== */}
        {/* 3. SOURCE & STATUS FILTER BAR (Mandatory Job 4.02 Separation)   */}
        {/* =============================================================== */}
        <section
          aria-label="Filter sumber data organik"
          className="flex flex-col justify-between gap-3 rounded-2xl border border-blueprint bg-white p-3.5 shadow-sm lg:flex-row lg:items-center"
        >
          {/* Prominent Source Tabs */}
          <div
            role="tablist"
            aria-label="Filter berdasarkan sumber lokasi"
            className="flex flex-wrap gap-1.5 rounded-xl bg-[#F2F6F2] p-1"
          >
            {(
              [
                { id: 'all', label: `Semua Sumber (${devices.length})` },
                { id: 'tempat_penampungan', label: `Tempat Penampungan (${penampunganBays.length})` },
                { id: 'lingkungan_warga', label: `Lingkungan Warga (${wargaPoints.length})` }
              ] as const
            ).map((tab) => {
              const active = sourceFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => updateFilters({ sumber: tab.id })}
                  className={`min-h-[40px] cursor-pointer rounded-lg px-3.5 py-2 text-xs font-semibold transition-all ${
                    active
                      ? 'bg-forest text-white shadow-sm'
                      : 'text-ink-muted hover:bg-white hover:text-ink'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Status Filter Pills + Search */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex flex-wrap gap-1">
              {(
                [
                  { id: 'all', label: 'Semua' },
                  { id: 'perhatian', label: `Perlu Perhatian (${stats.attentionCount})` },
                  { id: 'tersedia', label: 'Tersedia' },
                  { id: 'hampir_penuh', label: 'Hampir Penuh' },
                  { id: 'penuh', label: 'Penuh' },
                  { id: 'kosong', label: 'Kosong' },
                  { id: 'offline', label: `Offline / Lama (${staleCount})` }
                ] as const
              ).map((st) => {
                const active = statusFilter === st.id;
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => updateFilters({ status: st.id })}
                    className={`min-h-[36px] cursor-pointer rounded-lg border px-2.5 py-1 font-mono text-[11px] transition-colors ${
                      active
                        ? 'border-forest bg-forest-mist font-semibold text-forest'
                        : 'border-blueprint bg-white text-ink-muted hover:border-forest/40 hover:text-ink'
                    }`}
                  >
                    {st.label}
                  </button>
                );
              })}
            </div>

            <label className="relative flex items-center">
              <span className="sr-only">Cari bilik atau lokasi warga</span>
              <Search className="pointer-events-none absolute left-3 h-4 w-4 text-ink-subtle" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => updateFilters({ q: e.target.value })}
                placeholder="Cari bilik atau RT..."
                className="min-h-[40px] w-full rounded-xl border border-blueprint bg-canvas pl-9 pr-3 text-xs text-ink placeholder:text-ink-subtle focus:border-forest focus:bg-white sm:w-52"
              />
            </label>

            <label className="relative flex items-center">
              <span className="sr-only">Urutkan titik monitoring</span>
              <ArrowUpDown className="pointer-events-none absolute left-3 h-4 w-4 text-ink-subtle" />
              <select
                value={sortKey}
                onChange={(e) => updateFilters({ urut: e.target.value as SortKey })}
                className="min-h-[40px] w-full cursor-pointer appearance-none rounded-xl border border-blueprint bg-canvas pl-9 pr-3 text-xs text-ink focus:border-forest focus:bg-white sm:w-44"
              >
                {SORT_OPTIONS.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </section>

        {/* =============================================================== */}
        {/* 4. MONITORING CARDS GRID (Solid White + Style #3 Gauge!)        */}
        {/* =============================================================== */}
        <section aria-label="Daftar titik monitoring organik">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 px-1 font-mono text-[11px] text-ink-muted">
            <span aria-live="polite">
              Menampilkan <strong className="text-ink">{filteredDevices.length}</strong> dari{' '}
              {devices.length} titik
            </span>
            {hasActiveFilters && filteredDevices.length > 0 && (
              <button
                type="button"
                onClick={resetFilters}
                className="cursor-pointer rounded-lg border border-blueprint bg-white px-2.5 py-1 text-forest transition-colors hover:border-forest/50 hover:bg-forest-mist"
              >
                Atur ulang filter
              </button>
            )}
          </div>
          {filteredDevices.length === 0 ? (
            <div className="rounded-2xl border border-blueprint bg-white p-10 text-center">
              <p className="text-sm font-medium text-ink">
                Tidak ada titik monitoring yang cocok dengan filter tersebut.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-3 min-h-[40px] cursor-pointer rounded-xl bg-forest px-4 py-2 text-xs font-medium text-white hover:bg-forest-dark"
              >
                Atur Ulang Filter
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {filteredDevices.map((d) => (
                <DeviceCard
                  key={d.device_code}
                  device={d}
                  isSelected={d.device_code === selectedDevice.device_code}
                  onSelect={handleSelectDevice}
                />
              ))}
            </div>
          )}
        </section>

        {/* =============================================================== */}
        {/* 5. 2D ANALYTICS CHARTS (Pure Lightweight SVG, Zero WebGL!)      */}
        {/* =============================================================== */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <CapacityComparisonChart
            devices={filteredDevices}
            selectedCode={selectedDevice.device_code}
            onSelectDevice={setSelectedCode}
          />
          <DeviceTrendChart device={selectedDevice} />
        </div>

        {/* =============================================================== */}
        {/* 6. PORTAL INPUT PETUGAS & ADMIN (Public View Stays Read-Only)   */}
        {/* =============================================================== */}
        <section
          aria-label="Portal input data manual untuk admin dan petugas"
          className="rounded-2xl border border-blueprint bg-white p-5 shadow-sm sm:p-6"
        >
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-forest">
                <Lock className="h-3 w-3" />
                <span>DASHBOARD PUBLIK (READ-ONLY) · PORTAL PETUGAS</span>
              </span>
              <h2 className="mt-1.5 font-serif text-xl font-semibold text-ink">
                Perlu mencatat data sampah organik secara manual?
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                Halaman ini terbuka bagi masyarakat umum hanya untuk memantau kondisi komposter.
                Pencatatan berat, ketinggian tumpukan, pengosongan bilik, dan inspeksi format JSON
                API dilakukan melalui halaman khusus <strong className="font-semibold text-ink">Admin &amp; Petugas</strong>.
              </p>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2.5">
              {isAuthenticated && user ? (
                <Link
                  to="/petugas"
                  className="flex min-h-[44px] items-center gap-2 rounded-xl bg-forest-deep px-5 py-2.5 font-mono text-xs font-medium tracking-[0.12em] text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-forest"
                >
                  <ClipboardEdit className="h-4 w-4 text-forest-tint" />
                  <span>BUKA PANEL INPUT ({user.role.toUpperCase()})</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              ) : (
                <Link
                  to="/login"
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

        {/* Footer links */}
        <footer className="flex flex-col items-start justify-between gap-3 border-t border-blueprint pt-6 font-mono text-xs text-ink-muted sm:flex-row sm:items-center">
          <span>
            Komposter Pintar KKN · Dashboard Monitoring Sampah Organik
          </span>
          <div className="flex items-center gap-5">
            <Link to="/" className="inline-flex items-center gap-1 transition-colors hover:text-forest">
              <span>Beranda</span>
              <ArrowRight className="h-3 w-3" />
            </Link>
            <Link
              to="/petugas"
              className="inline-flex items-center gap-1 transition-colors hover:text-forest"
            >
              <span>Input Petugas</span>
              <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
        </footer>
      </div>
    </main>
  );
};
