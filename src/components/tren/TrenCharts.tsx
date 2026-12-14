import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { Jenis, RwStat, TimelinePoint } from '../../services/trenData';
import { JENIS_LABEL, dateLabel, fmt } from '../../services/trenData';

// One hue (forest). Phase is encoded by marker shape (filled = hari puncak, ring = hari ke-30),
// never by colour alone. Gray is the de-emphasis colour.
const FOREST = '#3F6B3A';
const MUTED_BAR = '#C9D5CD';
const GRID = '#E3EAE5';
const AXIS_TEXT = '#52635B';

/* ------------------------------------------------------------------ tooltip */
interface TipState {
  x: number;
  y: number;
  boxW: number;
  node: React.ReactNode;
}

function useTip() {
  const ref = useRef<HTMLDivElement>(null);
  const [tip, setTip] = useState<TipState | null>(null);

  const show = useCallback((e: React.SyntheticEvent<Element>, node: React.ReactNode) => {
    const box = ref.current?.getBoundingClientRect();
    if (!box) return;
    const t = e.currentTarget.getBoundingClientRect();
    setTip({ x: t.left - box.left + t.width / 2, y: t.top - box.top, boxW: box.width, node });
  }, []);
  const hide = useCallback(() => setTip(null), []);

  const el = tip ? (
    <div
      role="tooltip"
      className="pointer-events-none absolute z-20 w-max max-w-[240px] -translate-x-1/2 -translate-y-full rounded-lg bg-ink px-2.5 py-1.5 text-[11px] leading-snug text-white shadow-lg"
      style={{ left: Math.min(Math.max(tip.x, 100), Math.max(tip.boxW - 100, 100)), top: tip.y - 6 }}
    >
      {tip.node}
    </div>
  ) : null;

  return { ref, show, hide, el };
}

/* -------------------------------------------------------------- small utils */
function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setW(Math.round(entry.contentRect.width)));
    ro.observe(el);
    setW(Math.round(el.getBoundingClientRect().width));
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

function niceMax(v: number): number {
  if (v <= 0) return 1;
  const pow = Math.pow(10, Math.floor(Math.log10(v)));
  const n = v / pow;
  const step = n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10;
  return step * pow;
}

const signed = (v: number, d = 0) => {
  const r = Math.round(Math.abs(v) * 10 ** d) / 10 ** d;
  return `${r === 0 ? '' : v > 0 ? '+' : '−'}${fmt(r, d)}`;
};

export const LegendMarkers: React.FC = () => (
  <div className="flex flex-wrap items-center gap-3.5 font-mono text-[10px] text-ink-muted">
    <span className="flex items-center gap-1.5">
      <span className="inline-block h-3 w-3 rounded-full" style={{ background: FOREST }} />
      {JENIS_LABEL.puncak}
    </span>
    <span className="flex items-center gap-1.5">
      <span className="inline-block h-3 w-3 rounded-full border-2 bg-white" style={{ borderColor: FOREST }} />
      {JENIS_LABEL.akhir}
    </span>
  </div>
);

/* ------------------------------------------------------------ 1. timeline */
export const TimelineChart: React.FC<{ points: TimelinePoint[] }> = ({ points }) => {
  const [wrapRef, width] = useWidth<HTMLDivElement>();
  const { ref, show, hide, el } = useTip();
  const H = 244;
  const m = { l: 46, r: 18, t: 22, b: 34 };
  const innerW = Math.max(width - m.l - m.r, 10);
  const innerH = H - m.t - m.b;
  const n = points.length;

  if (n === 0) return <p className="py-10 text-center text-sm text-ink-muted">Tidak ada data untuk filter ini.</p>;

  const yMax = niceMax(Math.max(...points.map((p) => p.perJiwa)) * 1.12);
  const x = (i: number) => m.l + 16 + (n === 1 ? (innerW - 32) / 2 : (i / (n - 1)) * (innerW - 32));
  const y = (v: number) => m.t + innerH - (v / yMax) * innerH;
  const ticks = [0, 1, 2, 3, 4, 5].map((f) => (f / 5) * yMax);
  const labelEvery = Math.max(1, Math.ceil((n * 54) / innerW));
  const maxIdx = points.reduce((best, p, i) => (p.perJiwa > points[best].perJiwa ? i : best), 0);
  const direct = (i: number) => n <= 6 || i === 0 || i === n - 1 || i === maxIdx;
  const path = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(p.perJiwa).toFixed(1)}`).join(' ');

  return (
    <div ref={wrapRef} className="w-full">
      <div ref={ref} className="relative">
        {width > 0 && (
          <svg width={width} height={H} role="img" aria-label="Grafik organik per jiwa menurut tanggal pengukuran">
            {ticks.map((t) => (
              <g key={t}>
                <line x1={m.l} x2={width - m.r} y1={y(t)} y2={y(t)} stroke={GRID} strokeWidth={1} />
                <text x={m.l - 8} y={y(t) + 3.5} textAnchor="end" fontSize={10.5} fill={AXIS_TEXT} fontFamily="JetBrains Mono, monospace">
                  {fmt(t, yMax < 1 ? 2 : 1)}
                </text>
              </g>
            ))}
            {n > 1 && <path d={path} fill="none" stroke={FOREST} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />}
            {points.map((p, i) => (
              <g key={p.key}>
                {i % labelEvery === 0 || i === n - 1 ? (
                  <text x={x(i)} y={H - 12} textAnchor="middle" fontSize={10.5} fill={AXIS_TEXT} fontFamily="JetBrains Mono, monospace">
                    {dateLabel(p.bulan, p.hari)}
                  </text>
                ) : null}
                {direct(i) && (
                  <text x={x(i)} y={y(p.perJiwa) - 12} textAnchor="middle" fontSize={11} fontWeight={600} fill="#18221D">
                    {fmt(p.perJiwa, 2)}
                  </text>
                )}
                <circle
                  cx={x(i)}
                  cy={y(p.perJiwa)}
                  r={5.5}
                  fill={p.jenis === 'puncak' ? FOREST : '#FFFFFF'}
                  stroke={p.jenis === 'puncak' ? '#FFFFFF' : FOREST}
                  strokeWidth={2}
                  pointerEvents="none"
                />
                <circle
                  cx={x(i)}
                  cy={y(p.perJiwa)}
                  r={15}
                  fill="transparent"
                  tabIndex={0}
                  role="img"
                  aria-label={`${dateLabel(p.bulan, p.hari)}: ${fmt(p.perJiwa, 3)} kg organik per jiwa per hari`}
                  className="cursor-pointer outline-none focus-visible:stroke-[#3F6B3A] focus-visible:[stroke-width:2]"
                  onMouseEnter={(e) =>
                    show(
                      e,
                      <>
                        <b>
                          {dateLabel(p.bulan, p.hari)} · {JENIS_LABEL[p.jenis]}
                        </b>
                        <br />
                        {fmt(p.perJiwa, 3)} kg/jiwa/hari
                        <br />
                        {fmt(p.kk)} KK · {fmt(p.jiwa)} jiwa
                        <br />
                        {p.rws.length <= 4 ? p.rws.join(', ') : `${p.rws.length} RW`}
                      </>
                    )
                  }
                  onFocus={(e) =>
                    show(
                      e,
                      <>
                        <b>{dateLabel(p.bulan, p.hari)}</b>: {fmt(p.perJiwa, 3)} kg/jiwa/hari
                      </>
                    )
                  }
                  onMouseLeave={hide}
                  onBlur={hide}
                />
              </g>
            ))}
          </svg>
        )}
        {el}
      </div>
    </div>
  );
};

/* ----------------------------------------------------- 2. RW ranking bars */
export const RwRankBars: React.FC<{
  stats: RwStat[];
  jenis: Jenis;
  selectedRw: string;
  onSelect: (rw: string) => void;
}> = ({ stats, jenis, selectedRw, onSelect }) => {
  const { ref, show, hide, el } = useTip();
  const value = (s: RwStat) => (jenis === 'akhir' ? s.perJiwaAkhir : s.perJiwaPuncak);
  const sorted = [...stats].sort((a, b) => value(b) - value(a));
  const max = Math.max(...sorted.map(value), 0.0001);
  const hasSel = selectedRw !== 'semua';

  return (
    <div ref={ref} className="relative space-y-1.5">
      {sorted.map((s) => {
        const v = value(s);
        const active = !hasSel || s.rw === selectedRw;
        return (
          <button
            key={s.rw}
            type="button"
            aria-pressed={s.rw === selectedRw}
            aria-label={`${s.rw}: ${fmt(v, 3)} kg organik per jiwa per hari. Klik untuk memfilter.`}
            onClick={() => onSelect(s.rw === selectedRw ? 'semua' : s.rw)}
            onMouseEnter={(e) =>
              show(
                e,
                <>
                  <b>{s.rw}</b> · {JENIS_LABEL[jenis]}
                  <br />
                  {fmt(v, 3)} kg/jiwa/hari
                  <br />
                  {fmt(s.kk)} KK · {fmt(s.jiwa)} jiwa
                </>
              )
            }
            onMouseLeave={hide}
            onFocus={(e) => show(e, <><b>{s.rw}</b>: {fmt(v, 3)} kg/jiwa/hari</>)}
            onBlur={hide}
            className="group grid min-h-[30px] w-full cursor-pointer grid-cols-[48px_1fr_52px] items-center gap-2 rounded-md text-left hover:bg-forest-mist/60"
          >
            <span className="font-mono text-[11px] text-ink-muted">{s.rw}</span>
            <span className="relative block h-3.5">
              <span
                className="absolute inset-y-0 left-0 block rounded-r-[4px]"
                style={{ width: `${Math.max((v / max) * 100, 1.5)}%`, background: active ? FOREST : MUTED_BAR }}
              />
            </span>
            <span className="text-right font-mono text-[11px] font-semibold text-ink">{fmt(v, 2)}</span>
          </button>
        );
      })}
      {el}
    </div>
  );
};

/* --------------------------------------------- 3. peak -> day 30 per RW */
export const RwChangeRows: React.FC<{
  stats: RwStat[];
  selectedRw: string;
  onSelect: (rw: string) => void;
}> = ({ stats, selectedRw, onSelect }) => {
  const { ref, show, hide, el } = useTip();
  const rows = stats.filter((s) => s.changePct !== null).sort((a, b) => (a.changePct ?? 0) - (b.changePct ?? 0));
  const max = niceMax(Math.max(...rows.flatMap((s) => [s.perJiwaPuncak, s.perJiwaAkhir]), 0.0001) * 1.05);
  const pos = (v: number) => `${(v / max) * 100}%`;
  const hasSel = selectedRw !== 'semua';

  if (rows.length === 0) {
    return <p className="py-8 text-center text-sm text-ink-muted">Perbandingan hari puncak dan hari ke-30 belum tersedia.</p>;
  }

  return (
    <div ref={ref} className="relative">
      <div className="space-y-1">
        {rows.map((s) => {
          const lo = Math.min(s.perJiwaPuncak, s.perJiwaAkhir);
          const hi = Math.max(s.perJiwaPuncak, s.perJiwaAkhir);
          const active = !hasSel || s.rw === selectedRw;
          return (
            <div key={s.rw} className="grid min-h-[32px] grid-cols-[48px_1fr_52px] items-center gap-2">
              <button
                type="button"
                onClick={() => onSelect(s.rw === selectedRw ? 'semua' : s.rw)}
                aria-pressed={s.rw === selectedRw}
                className="cursor-pointer rounded text-left font-mono text-[11px] text-ink-muted hover:text-ink"
              >
                {s.rw}
              </button>
              <div className="relative mx-2 h-[26px]">
                <span aria-hidden className="absolute inset-x-0 top-1/2 h-px bg-[#E3EAE5]" />
                <span
                  aria-hidden
                  className="absolute top-1/2 h-[3px] -translate-y-1/2 rounded-full"
                  style={{ left: pos(lo), width: `calc(${pos(hi)} - ${pos(lo)})`, background: active ? '#8FB08A' : MUTED_BAR }}
                />
                {(['puncak', 'akhir'] as const).map((j) => {
                  const v = j === 'puncak' ? s.perJiwaPuncak : s.perJiwaAkhir;
                  return (
                    <span
                      key={j}
                      tabIndex={0}
                      role="img"
                      aria-label={`${s.rw} ${JENIS_LABEL[j]}: ${fmt(v, 3)} kg per jiwa per hari`}
                      onMouseEnter={(e) =>
                        show(
                          e,
                          <>
                            <b>{s.rw}</b> · {JENIS_LABEL[j]}
                            <br />
                            {fmt(v, 3)} kg/jiwa/hari
                          </>
                        )
                      }
                      onFocus={(e) => show(e, <><b>{s.rw}</b> {JENIS_LABEL[j]}: {fmt(v, 3)}</>)}
                      onMouseLeave={hide}
                      onBlur={hide}
                      className="absolute top-1/2 block h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 cursor-pointer rounded-full outline-none focus-visible:ring-2 focus-visible:ring-forest focus-visible:ring-offset-1"
                      style={{
                        left: pos(v),
                        background: j === 'puncak' ? (active ? FOREST : '#9AAAA1') : '#FFFFFF',
                        border: `2px solid ${active ? FOREST : '#9AAAA1'}`,
                        boxShadow: '0 0 0 2px #FFFFFF'
                      }}
                    />
                  );
                })}
              </div>
              <span className="text-right font-mono text-[11px] font-semibold text-ink">{signed(s.changePct ?? 0)}%</span>
            </div>
          );
        })}
      </div>
      <div className="mt-1 grid grid-cols-[48px_1fr_52px] gap-2 font-mono text-[10px] text-ink-subtle">
        <span />
        <span className="mx-2 flex justify-between">
          <span>0</span>
          <span>{fmt(max / 2, max < 1 ? 2 : 1)}</span>
          <span>{fmt(max, max < 1 ? 2 : 1)} kg/jiwa/hari</span>
        </span>
        <span />
      </div>
      {el}
    </div>
  );
};

/* ------------------------------------------------ 4. household size bars */
export const SizeColumns: React.FC<{ data: { ukuran: string; kk: number; jiwa: number }[] }> = ({ data }) => {
  const { ref, show, hide, el } = useTip();
  const total = data.reduce((s, d) => s + d.kk, 0);
  const max = Math.max(...data.map((d) => d.kk), 1);
  const HEIGHT = 150;

  return (
    <div ref={ref} className="relative">
      <div className="flex items-end gap-1.5 sm:gap-2.5" style={{ height: HEIGHT + 22 }}>
        {data.map((d) => {
          const h = Math.max((d.kk / max) * HEIGHT, d.kk > 0 ? 3 : 0);
          const share = total > 0 ? (d.kk / total) * 100 : 0;
          return (
            <div key={d.ukuran} className="flex min-w-0 flex-1 flex-col items-center justify-end">
              <span className="mb-1 font-mono text-[10.5px] font-semibold text-ink">{fmt(d.kk)}</span>
              <span
                tabIndex={0}
                role="img"
                aria-label={`${d.ukuran} anggota: ${fmt(d.kk)} rumah tangga (${fmt(share, 1)}%)`}
                onMouseEnter={(e) =>
                  show(
                    e,
                    <>
                      <b>{d.ukuran} anggota</b>
                      <br />
                      {fmt(d.kk)} KK ({fmt(share, 1)}%)
                      <br />
                      {fmt(d.jiwa)} jiwa
                    </>
                  )
                }
                onFocus={(e) => show(e, <><b>{d.ukuran} anggota</b>: {fmt(d.kk)} KK</>)}
                onMouseLeave={hide}
                onBlur={hide}
                className="block w-full max-w-[44px] cursor-pointer rounded-t-[4px] outline-none focus-visible:ring-2 focus-visible:ring-forest"
                style={{ height: h, background: FOREST }}
              />
            </div>
          );
        })}
      </div>
      <div className="mt-1.5 flex gap-1.5 border-t border-[#E3EAE5] pt-1.5 sm:gap-2.5">
        {data.map((d) => (
          <span key={d.ukuran} className="min-w-0 flex-1 text-center font-mono text-[10.5px] text-ink-muted">
            {d.ukuran}
          </span>
        ))}
      </div>
      <p className="mt-1 text-center font-mono text-[10px] text-ink-subtle">jumlah anggota keluarga per rumah tangga</p>
      {el}
    </div>
  );
};
