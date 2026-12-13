import React, { useState } from 'react';
import type { CapacityStatus, OrganicDeviceTelemetry } from '../../types/telemetry';
import { CAPACITY_STATUS_LABELS, SOURCE_LABELS } from '../../types/telemetry';

interface ComparisonChartProps {
  devices: OrganicDeviceTelemetry[];
  selectedCode: string;
  onSelectDevice: (deviceCode: string) => void;
}

const BAR_COLOR: Record<CapacityStatus, string> = {
  tersedia: '#3F6B3A',
  hampir_penuh: '#D97706',
  penuh: '#DC2626',
  kosong: '#94A3B8'
};

export const CapacityComparisonChart: React.FC<ComparisonChartProps> = ({
  devices,
  selectedCode,
  onSelectDevice
}) => {
  return (
    <section className="rounded-2xl border border-blueprint bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-blueprint/70 pb-3.5">
        <div>
          <h2 className="font-serif text-xl font-semibold text-ink">
            Perbandingan Kapasitas &amp; Berat
          </h2>
          <p className="mt-0.5 text-xs text-ink-muted">
            Klik atau fokus salah satu batang untuk memeriksa tren harian titik tersebut.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 font-mono text-[10px] text-ink-muted">
          <span className="flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#3F6B3A]" /> Tersedia
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#D97706]" /> ≥65% Hampir Penuh
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#DC2626]" /> ≥90% Penuh
          </span>
        </div>
      </div>

      {devices.length === 0 ? (
        <div className="py-12 text-center text-sm text-ink-muted">
          Tidak ada perangkat yang cocok dengan filter saat ini.
        </div>
      ) : (
        <div className="relative mt-5 overflow-x-auto pb-1">
          {/* Threshold guide lines (65% and 90%) */}
          <div className={`relative h-56 w-full ${devices.length > 9 ? 'min-w-[660px]' : ''}`}>
            <div
              aria-hidden="true"
              style={{ bottom: '90%' }}
              className="pointer-events-none absolute inset-x-0 flex items-center justify-end border-t border-dashed border-red-300"
            >
              <span className="-mt-4 bg-white px-1 font-mono text-[9px] text-red-700">
                90% PENUH
              </span>
            </div>
            <div
              aria-hidden="true"
              style={{ bottom: '65%' }}
              className="pointer-events-none absolute inset-x-0 flex items-center justify-end border-t border-dashed border-amber-300"
            >
              <span className="-mt-4 bg-white px-1 font-mono text-[9px] text-amber-700">
                65% WASPADA
              </span>
            </div>

            {/* Interactive accessible bars */}
            <div className="relative z-10 flex h-full items-end gap-1.5 pt-4 sm:gap-2">
              {devices.map((d) => {
                const isSelected = d.device_code === selectedCode;
                const compactBars = devices.length > 9;
                const shortLabel =
                  d.source_type === 'tempat_penampungan'
                    ? compactBars
                      ? `#${d.bay_number}`
                      : `Bilik ${d.bay_number}`
                    : d.name.replace('Titik Warga ', '');
                const barHeight = Math.max(6, Math.min(100, d.capacity_percent));

                return (
                  <button
                    key={d.device_code}
                    type="button"
                    onClick={() => onSelectDevice(d.device_code)}
                    aria-pressed={isSelected}
                    aria-label={`${d.name}: kapasitas ${d.capacity_percent.toFixed(0)} persen, berat ${d.weight_kg.toFixed(1)} kilogram, status ${CAPACITY_STATUS_LABELS[d.capacity_status]}`}
                    className={`group flex h-full flex-1 cursor-pointer flex-col items-center justify-end rounded-lg px-0.5 pt-2 transition-colors ${
                      isSelected ? 'bg-forest-mist/70 ring-1 ring-forest/35' : 'hover:bg-ivory'
                    }`}
                  >
                    <span className="mb-1 font-mono text-[10px] font-semibold tabular-nums text-ink">
                      {Math.round(d.capacity_percent)}%
                    </span>
                    <div className="flex w-full max-w-[34px] flex-1 items-end">
                      <div
                        style={{
                          height: `${barHeight}%`,
                          backgroundColor: BAR_COLOR[d.capacity_status]
                        }}
                        className="w-full rounded-t-lg transition-all duration-500 ease-out group-hover:opacity-90"
                      />
                    </div>
                    <span className="mt-2 truncate font-mono text-[10px] font-medium text-ink">
                      {shortLabel}
                    </span>
                    <span className="pb-1 font-mono text-[9px] tabular-nums text-ink-muted">
                      {d.weight_kg.toFixed(0)}kg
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

interface TrendChartProps {
  device: OrganicDeviceTelemetry;
}

export const DeviceTrendChart: React.FC<TrendChartProps> = ({ device }) => {
  const [focusedIdx, setFocusedIdx] = useState<number>(device.history.length - 1);
  const pts = device.history;
  const activeIdx = Math.min(focusedIdx, Math.max(0, pts.length - 1));
  const activePt = pts[activeIdx] ?? pts[pts.length - 1];

  const width = 460;
  const height = 195;
  const padL = 34;
  const padR = 16;
  const padT = 16;
  const padB = 28;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const maxW = Math.max(device.max_weight_kg, ...pts.map((p) => p.weight_kg), 10);

  const getX = (idx: number) =>
    pts.length <= 1 ? padL + plotW / 2 : padL + (idx / (pts.length - 1)) * plotW;
  const getYWeight = (w: number) => padT + plotH - (w / maxW) * plotH;
  const getYCap = (c: number) => padT + plotH - (c / 100) * plotH;

  const weightPath = pts
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getYWeight(p.weight_kg).toFixed(1)}`)
    .join(' ');

  const weightArea = `${weightPath} L ${getX(pts.length - 1).toFixed(1)} ${(padT + plotH).toFixed(1)} L ${getX(0).toFixed(1)} ${(padT + plotH).toFixed(1)} Z`;

  const capPath = pts
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getYCap(p.capacity_percent).toFixed(1)}`)
    .join(' ');

  return (
    <section className="rounded-2xl border border-blueprint bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-blueprint/70 pb-3.5">
        <div>
          <div className="flex items-center gap-2">
            <span className="rounded bg-forest-mist px-2 py-0.5 font-mono text-[10px] font-semibold text-forest">
              {device.device_code}
            </span>
            <span className="font-mono text-[10px] text-ink-muted">
              {SOURCE_LABELS[device.source_type]}
            </span>
          </div>
          <h2 className="mt-1 font-serif text-xl font-semibold text-ink">
            Tren 7 Hari — {device.name}
          </h2>
        </div>

        {/* Distinct solid vs dashed series legend (ui-ux-pro-max accessibility rule!) */}
        <div className="flex items-center gap-3 font-mono text-[10px] text-ink-muted">
          <span className="flex items-center gap-1.5">
            <span className="h-0.5 w-4 bg-forest" /> Berat (kg)
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-0.5 w-4 border-t-2 border-dashed border-sky-700" /> Kapasitas (%)
          </span>
        </div>
      </div>

      <div className="mt-4">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-48 w-full overflow-visible"
          role="img"
          aria-label={`Grafik tren 7 hari untuk ${device.name}: berat terkini ${device.weight_kg} kg dan kapasitas ${device.capacity_percent} persen`}
        >
          <defs>
            <linearGradient id="weightAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#3F6B3A" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#3F6B3A" stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {/* Horizontal percentage grid lines */}
          {[0, 25, 50, 75, 100].map((v) => {
            const y = getYCap(v);
            return (
              <g key={v}>
                <line
                  x1={padL}
                  y1={y}
                  x2={width - padR}
                  y2={y}
                  stroke="#E8EFE9"
                  strokeWidth="1"
                />
                <text
                  x={padL - 6}
                  y={y + 3}
                  textAnchor="end"
                  className="fill-ink-subtle font-mono"
                  style={{ fontSize: '9px' }}
                >
                  {v}%
                </text>
              </g>
            );
          })}

          {/* Weight Area + Solid Forest Line */}
          <path d={weightArea} fill="url(#weightAreaGrad)" />
          <path
            d={weightPath}
            fill="none"
            stroke="#3F6B3A"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Capacity Dashed Sky Line */}
          <path
            d={capPath}
            fill="none"
            stroke="#0369A1"
            strokeWidth="2"
            strokeDasharray="5 4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Interactive Data Points */}
          {pts.map((p, idx) => {
            const x = getX(idx);
            const yw = getYWeight(p.weight_kg);
            const yc = getYCap(p.capacity_percent);
            const isFocused = idx === activeIdx;
            return (
              <g key={p.label}>
                {isFocused && (
                  <line
                    x1={x}
                    y1={padT}
                    x2={x}
                    y2={padT + plotH}
                    stroke="#3F6B3A"
                    strokeOpacity="0.3"
                    strokeDasharray="3 3"
                  />
                )}
                <circle
                  cx={x}
                  cy={yw}
                  r={isFocused ? 4.5 : 3}
                  fill="#3F6B3A"
                  stroke="#FFFFFF"
                  strokeWidth="1.5"
                />
                <rect
                  x={x - 3}
                  y={yc - 3}
                  width="6"
                  height="6"
                  rx="1"
                  fill="#0369A1"
                  stroke="#FFFFFF"
                  strokeWidth="1.2"
                />
                <text
                  x={x}
                  y={height - 6}
                  textAnchor="middle"
                  className={`font-mono ${isFocused ? 'fill-ink font-semibold' : 'fill-ink-muted'}`}
                  style={{ fontSize: '9.5px' }}
                >
                  {p.label}
                </text>
                {/* Invisible wider interactive hit zone */}
                <rect
                  x={x - 24}
                  y={padT}
                  width="48"
                  height={plotH + 24}
                  fill="transparent"
                  className="cursor-pointer"
                  tabIndex={0}
                  role="button"
                  aria-label={`${p.label}: berat ${p.weight_kg} kg, tinggi ${p.height_cm} cm (${p.capacity_percent}%)`}
                  onMouseEnter={() => setFocusedIdx(idx)}
                  onFocus={() => setFocusedIdx(idx)}
                  onClick={() => setFocusedIdx(idx)}
                />
              </g>
            );
          })}
        </svg>

        {/* Keyboard & Screen-Reader Accessible Value Readout */}
        {activePt && (
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-blueprint/80 bg-canvas px-3.5 py-2 font-mono text-xs">
            <span className="font-semibold text-forest">{activePt.label}</span>
            <div className="flex flex-wrap items-center gap-4 tabular-nums">
              <span className="text-ink">
                Berat: <strong>{activePt.weight_kg.toFixed(1)} kg</strong>
              </span>
              <span className="text-sky-800">
                Ketinggian: <strong>{activePt.height_cm.toFixed(1)} cm</strong> (
                {activePt.capacity_percent.toFixed(0)}%)
              </span>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
