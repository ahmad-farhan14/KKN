import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AlertTriangle, Info, RotateCcw, TrendingDown } from 'lucide-react';
import {
  JENIS_LABEL,
  fmt,
  loadTrenData,
  matches,
  monthlyAverage,
  perJiwa,
  sizeDistribution,
  statsByRw,
  timeline
} from '../../services/trenData';
import type { Jenis, TrenData } from '../../services/trenData';
import { LegendMarkers, RwChangeRows, RwRankBars, SizeColumns, TimelineChart } from './TrenCharts';

const CARD = 'rounded-2xl border border-blueprint bg-white p-5 shadow-sm';

const ChartCard: React.FC<{
  title: string;
  hint: string;
  right?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}> = ({ title, hint, right, children, className = '' }) => (
  <section className={`${CARD} ${className}`}>
    <div className="flex flex-wrap items-start justify-between gap-2 border-b border-blueprint/70 pb-3.5">
      <div>
        <h2 className="font-serif text-xl font-semibold text-ink">{title}</h2>
        <p className="mt-0.5 max-w-[60ch] text-xs text-ink-muted">{hint}</p>
      </div>
      {right}
    </div>
    <div className="mt-4">{children}</div>
  </section>
);

const Tile: React.FC<{ label: string; value: string; unit?: string; note?: string; warn?: boolean; wide?: boolean }> = ({
  wide,
  label,
  value,
  unit,
  note,
  warn
}) => (
  <div className={`rounded-2xl border border-blueprint bg-white p-4 shadow-sm ${wide ? 'col-span-2 lg:col-span-1' : ''}`}>
    <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted">{label}</p>
    <p className="mt-1.5 flex items-baseline gap-1.5">
      <span className="font-serif text-[28px] font-semibold leading-none text-ink">{value}</span>
      {unit && <span className="font-mono text-[11px] text-ink-muted">{unit}</span>}
    </p>
    {note && (
      <p className={`mt-2 flex items-center gap-1 text-[11px] ${warn ? 'text-amber-700' : 'text-ink-subtle'}`}>
        {warn && <AlertTriangle className="h-3 w-3 shrink-0" />}
        {note}
      </p>
    )}
  </div>
);

export const RtRwPanel: React.FC = () => {
  const [data, setData] = useState<TrenData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [params, setParams] = useSearchParams();

  useEffect(() => {
    const ctl = new AbortController();
    loadTrenData(ctl.signal)
      .then(setData)
      .catch((e: unknown) => {
        if ((e as Error).name !== 'AbortError') setError((e as Error).message);
      });
    return () => ctl.abort();
  }, []);

  const rwList = useMemo(() => (data ? Array.from(new Set(data.baris.map((r) => r.rw))).sort() : []), [data]);

  // Filters live in the URL, so a filtered view can be shared as a link.
  const bulanParam = params.get('bulan') ?? 'semua';
  const bulan = data && data.bulan.some((b) => b.kode === bulanParam) ? bulanParam : 'semua';
  const rwParam = params.get('rw') ?? 'semua';
  const rw = rwList.includes(rwParam) ? rwParam : 'semua';
  const jenis: Jenis = params.get('ukur') === 'puncak' ? 'puncak' : 'akhir';

  const setParam = (key: string, value: string, fallback: string) => {
    const next = new URLSearchParams(params);
    if (value === fallback) next.delete(key);
    else next.set(key, value);
    setParams(next, { replace: true });
  };
  const resetFilters = () => {
    const next = new URLSearchParams(params);
    ['bulan', 'rw', 'ukur'].forEach((k) => next.delete(k));
    setParams(next, { replace: true });
  };
  const filtered = bulan !== 'semua' || rw !== 'semua' || jenis !== 'akhir';

  const view = useMemo(() => {
    if (!data) return null;
    const f = { bulan, rw };
    const rowsMonthOnly = data.baris.filter((r) => matches(r, { bulan, rw: 'semua' }));
    const rowsSel = data.baris.filter((r) => matches(r, f));
    const kpi = monthlyAverage(rowsSel.filter((r) => r.jenis === jenis));
    const stats = statsByRw(rowsMonthOnly);
    return {
      kpi,
      stats,
      points: timeline(rowsSel),
      sizes: sizeDistribution(
        rowsSel.filter((r) => r.jenis === jenis),
        data.ukuran
      )
    };
  }, [data, bulan, rw, jenis]);

  if (error) {
    return (
      <div className="py-6 text-ink">
        <div className="mx-auto max-w-xl">
          <div className={`${CARD} text-center`}>
            <AlertTriangle className="mx-auto h-6 w-6 text-amber-600" />
            <h2 className="mt-2 font-serif text-xl font-semibold">Data tren belum tersedia</h2>
            <p className="mt-1.5 text-sm text-ink-muted">
              File <code className="font-mono text-xs">public/data/tren.json</code> tidak bisa dimuat ({error}). Buat dengan
              menjalankan <code className="font-mono text-xs">python analytics/analisis_tren.py file.xlsx</code>.
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (!data || !view) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <div className="rounded-2xl border border-white/80 bg-white/80 px-5 py-3 font-mono text-xs text-ink-muted shadow-sm">
          Memuat data tren...
        </div>
      </div>
    );
  }

  const { kpi, stats, points, sizes } = view;
  const t = kpi.totals;
  const monthSuffix = kpi.months > 1 ? ` · rata-rata ${kpi.months} bulan` : '';
  const negRw = stats.filter((s) => s.residuAkhir < 0).map((s) => s.rw);
  const koreksi = data.kualitas.reduce((sum, k) => sum + (k.koreksi_residu ?? 0), 0);
  const selectedMonthLabel = bulan === 'semua' ? 'Semua bulan' : data.bulan.find((b) => b.kode === bulan)?.label;

  // Findings are computed from the data, not hand-written.
  const withChange = stats.filter((s) => s.changePct !== null);
  const biggestDrop = withChange.length ? withChange.reduce((a, b) => ((a.changePct ?? 0) <= (b.changePct ?? 0) ? a : b)) : null;
  const flattest = withChange.length ? withChange.reduce((a, b) => (Math.abs(a.changePct ?? 0) <= Math.abs(b.changePct ?? 0) ? a : b)) : null;
  const value = (s: (typeof stats)[number]) => (jenis === 'akhir' ? s.perJiwaAkhir : s.perJiwaPuncak);
  const highest = stats.length ? stats.reduce((a, b) => (value(a) >= value(b) ? a : b)) : null;

  const chip = (active: boolean) =>
    `min-h-[36px] cursor-pointer rounded-full border px-3.5 py-1.5 font-sans text-xs font-medium transition-colors ${
      active ? 'border-forest bg-forest text-white shadow-sm' : 'border-forest/15 bg-white text-ink-muted hover:bg-forest-mist hover:text-ink'
    }`;

  return (
    <div className="text-ink">
      <div className="space-y-5">
        {/* ------------------------------------------------ header */}
        <header>
          <h2 className="font-serif text-2xl font-semibold tracking-tight text-ink">
            Timbulan sampah organik <span className="italic font-normal text-forest">per RW</span>
          </h2>
          <p className="mt-1.5 max-w-[68ch] text-sm leading-relaxed text-ink-muted">
            Hasil analisis data pengisian warga ({fmt(data.meta.rumah_tangga)} rumah tangga, {rwList.length} RW). Setiap rumah
            tangga punya dua pengukuran: <b className="font-semibold text-ink">hari puncak</b> (tanggal timbulan terbesar, berbeda
            tiap RW) dan <b className="font-semibold text-ink">hari ke-30</b>.
          </p>
        </header>

        {/* ------------------------------------------------ filters */}
        <section aria-label="Filter data tren" className={`${CARD} space-y-3.5`}>
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted">Bulan</span>
            <button type="button" aria-pressed={bulan === 'semua'} className={chip(bulan === 'semua')} onClick={() => setParam('bulan', 'semua', 'semua')}>
              Semua bulan
            </button>
            {data.bulan.map((b) => (
              <button key={b.kode} type="button" aria-pressed={bulan === b.kode} className={chip(bulan === b.kode)} onClick={() => setParam('bulan', b.kode, 'semua')}>
                {b.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
            <label className="flex items-center gap-2">
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted">RW</span>
              <select
                value={rw}
                onChange={(e) => setParam('rw', e.target.value, 'semua')}
                className="min-h-[36px] cursor-pointer rounded-full border border-forest/15 bg-white px-3 text-xs font-medium text-ink"
              >
                <option value="semua">Semua RW</option>
                {rwList.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </label>

            <div className="flex items-center gap-2" role="group" aria-label="Jenis pengukuran">
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted">Pengukuran</span>
              {(['akhir', 'puncak'] as const).map((j) => (
                <button key={j} type="button" aria-pressed={jenis === j} className={chip(jenis === j)} onClick={() => setParam('ukur', j, 'akhir')}>
                  {JENIS_LABEL[j]}
                </button>
              ))}
            </div>

            {filtered && (
              <button type="button" onClick={resetFilters} className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-medium text-forest hover:bg-forest-mist">
                <RotateCcw className="h-3.5 w-3.5" /> Atur ulang
              </button>
            )}
          </div>

          {data.bulan.length < 2 && (
            <p className="flex items-start gap-1.5 text-[11px] leading-relaxed text-ink-subtle">
              <Info className="mt-0.5 h-3 w-3 shrink-0" />
              File ini hanya memuat {data.bulan[0]?.label ?? 'satu bulan'}. Bulan lain (misalnya Desember) muncul di sini
              otomatis setelah file Excel-nya diproses dengan <code className="font-mono">analytics/analisis_tren.py</code>.
            </p>
          )}
        </section>

        {/* ------------------------------------------------ KPI */}
        <section aria-label="Ringkasan" className="grid grid-cols-2 gap-3 lg:grid-cols-5">
          <Tile label="Rumah tangga" value={fmt(t.kk)} note={`${selectedMonthLabel}${rw !== 'semua' ? ` · ${rw}` : ''}`} />
          <Tile label="Jiwa" value={fmt(t.jiwa)} note={t.kk > 0 ? `${fmt(t.jiwa / t.kk, 1)} per KK` : undefined} />
          <Tile label="Organik" value={fmt(t.organik, 1)} unit="kg/hari" note={`${JENIS_LABEL[jenis]}${monthSuffix}`} />
          <Tile label="Organik per jiwa" value={fmt(perJiwa(t), 3)} unit="kg/hari" note={JENIS_LABEL[jenis]} />
          <Tile
            wide
            label="Residu"
            value={fmt(t.residu, 1)}
            unit="kg/hari"
            note={
              koreksi > 0
                ? 'Sudah dikoreksi dari nilai negatif, lihat catatan'
                : t.residu < 0 || (rw === 'semua' && negRw.length > 0)
                  ? 'Ada nilai negatif, lihat catatan data'
                  : JENIS_LABEL[jenis]
            }
            warn={koreksi > 0 || t.residu < 0 || (rw === 'semua' && negRw.length > 0)}
          />
        </section>

        {/* ------------------------------------------------ findings */}
        {biggestDrop && flattest && highest && (
          <section aria-label="Temuan" className="rounded-2xl border border-forest/15 bg-forest-mist/70 p-4 sm:p-5">
            <h2 className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-forest">
              <TrendingDown className="h-3.5 w-3.5" /> Temuan ({selectedMonthLabel})
            </h2>
            <ul className="mt-2 space-y-1.5 text-sm leading-relaxed text-ink">
              <li>
                <b>{biggestDrop.rw}</b> turun paling besar dari hari puncak ke hari ke-30: {fmt(biggestDrop.perJiwaPuncak, 2)} →{' '}
                {fmt(biggestDrop.perJiwaAkhir, 2)} kg/jiwa/hari (−{fmt(Math.abs(biggestDrop.changePct ?? 0), 0)}%).
              </li>
              {flattest.rw !== biggestDrop.rw && (
                <li>
                  <b>{flattest.rw}</b> hampir tidak berubah ({fmt(Math.abs(flattest.changePct ?? 0), 1)}% dari hari puncak).
                </li>
              )}
              <li>
                Organik per jiwa tertinggi pada {JENIS_LABEL[jenis].toLowerCase()}: <b>{highest.rw}</b> ({fmt(value(highest), 2)} kg/jiwa/hari).
              </li>
            </ul>
          </section>
        )}

        {/* ------------------------------------------------ charts */}
        <ChartCard
          title="Tren menurut tanggal pengukuran"
          hint={
            data.bulan.length > 1
              ? 'Organik per jiwa per hari. Titik diurutkan menurut tanggal pada bulan yang dipilih.'
              : 'Organik per jiwa per hari pada tiap tanggal pengukuran. Tiap tanggal mencakup RW yang berbeda (arahkan kursor ke titik).'
          }
          right={<LegendMarkers />}
        >
          <TimelineChart points={points} />
        </ChartCard>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <ChartCard
            title="Hari puncak → hari ke-30"
            hint="Organik per jiwa per hari di tiap RW, diurutkan dari penurunan terbesar. Angka di kanan = perubahan. Klik nama RW untuk memfilter."
            right={<LegendMarkers />}
          >
            <RwChangeRows stats={stats} selectedRw={rw} onSelect={(v) => setParam('rw', v, 'semua')} />
          </ChartCard>

          <ChartCard
            title={`Peringkat RW · ${JENIS_LABEL[jenis]}`}
            hint="Organik per jiwa per hari (kg). Klik batang untuk memfilter RW, klik lagi untuk melepas."
          >
            <RwRankBars stats={stats} jenis={jenis} selectedRw={rw} onSelect={(v) => setParam('rw', v, 'semua')} />
          </ChartCard>
        </div>

        <ChartCard
          title="Ukuran rumah tangga"
          hint={`Jumlah rumah tangga menurut jumlah anggota (${selectedMonthLabel}${rw !== 'semua' ? `, ${rw}` : ''}).`}
        >
          <SizeColumns data={sizes} />
        </ChartCard>

        {/* ------------------------------------------------ table */}
        <section className={CARD} aria-label="Tabel per RW">
          <h2 className="font-serif text-xl font-semibold text-ink">Tabel per RW</h2>
          <p className="mt-0.5 text-xs text-ink-muted">Sama dengan grafik di atas, dalam bentuk angka. Mengikuti filter bulan.</p>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-xs">
              <thead>
                <tr className="border-b border-blueprint font-mono text-[10px] uppercase tracking-[0.1em] text-ink-muted">
                  <th className="py-2 pr-3 font-medium">RW</th>
                  <th className="px-3 py-2 text-right font-medium">KK</th>
                  <th className="px-3 py-2 text-right font-medium">Jiwa</th>
                  <th className="px-3 py-2 text-right font-medium">Organik kg (hari 30)</th>
                  <th className="px-3 py-2 text-right font-medium">Residu kg{koreksi > 0 ? '*' : ''} (hari 30)</th>
                  <th className="px-3 py-2 text-right font-medium">Puncak kg/jiwa</th>
                  <th className="px-3 py-2 text-right font-medium">Hari 30 kg/jiwa</th>
                  <th className="py-2 pl-3 text-right font-medium">Perubahan</th>
                </tr>
              </thead>
              <tbody>
                {stats.map((s) => (
                  <tr
                    key={s.rw}
                    className={`border-b border-blueprint/60 ${s.rw === rw ? 'bg-forest-mist/70 font-semibold' : ''}`}
                  >
                    <td className="whitespace-nowrap py-2 pr-3 font-mono">{s.rw}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{fmt(s.kk)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{fmt(s.jiwa)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{fmt(s.organikAkhir, 1)}</td>
                    <td className={`px-3 py-2 text-right tabular-nums ${s.residuAkhir < 0 ? 'text-amber-700' : ''}`}>
                      {s.residuAkhir < 0 && <AlertTriangle className="mr-1 inline h-3 w-3 -translate-y-px" aria-label="Nilai negatif" />}
                      {fmt(s.residuAkhir, 1)}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums">{fmt(s.perJiwaPuncak, 3)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{fmt(s.perJiwaAkhir, 3)}</td>
                    <td className="py-2 pl-3 text-right tabular-nums">
                      {s.changePct === null ? '–' : `${s.changePct > 0 ? '+' : s.changePct < 0 ? '−' : ''}${fmt(Math.abs(s.changePct), 1)}%`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {koreksi > 0 && (
            <p className="mt-2 text-[11px] text-ink-subtle">* Residu: nilai negatif pada data asli sudah diubah menjadi positif (nilai mutlak).</p>
          )}
        </section>

        {/* ------------------------------------------------ data quality */}
        <section className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 sm:p-5" aria-label="Catatan kualitas data">
          <h2 className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-amber-800">
            <AlertTriangle className="h-3.5 w-3.5" /> Catatan kualitas data
          </h2>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-[13px] leading-relaxed text-ink-muted">
            <li>
              Rumah tangga dengan ukuran keluarga sama di RW yang sama memiliki angka identik. Data ini tampak hasil pembagian dari total
              RW, bukan timbangan per rumah. Bacalah sebagai gambaran per RW, bukan per rumah tangga.
            </li>
            {data.kualitas.map((k) => (
              <li key={k.file + k.bulan}>
                {(k.koreksi_residu ?? 0) > 0 ? (
                  <>
                    {k.bulan}: {fmt(k.koreksi_residu ?? 0)} nilai residu yang semula negatif di data asli diubah menjadi positif (nilai
                    mutlak) sebelum dianalisis. Angka residu karena itu hanya perkiraan, bukan hasil timbangan, terutama di RW yang
                    banyak nilai negatifnya.
                  </>
                ) : (
                  <>
                    {k.bulan}: {fmt(k.residu_negatif_puncak)} baris residu negatif (hari puncak) dan {fmt(k.residu_negatif_akhir)} (hari
                    ke-30) dari {fmt(k.rumah_tangga)} rumah tangga
                    {negRw.length > 0 && ` · total residu negatif pada ${negRw.join(', ')}`}.
                    {k.residu_negatif_puncak + k.residu_negatif_akhir > 0 && ' Nilai residu agregat perlu dicek ulang di sumbernya.'}
                  </>
                )}
              </li>
            ))}
          </ul>
          <p className="mt-2 font-mono text-[10px] text-ink-subtle">
            Sumber: {data.meta.sumber.join(', ')} · diproses {new Date(data.meta.dibuat).toLocaleDateString('id-ID')}
          </p>
        </section>
      </div>
    </div>
  );
};

