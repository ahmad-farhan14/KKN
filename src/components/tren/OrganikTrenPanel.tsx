import React, { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTelemetry } from '../../services/telemetryContext';
import type { BayBlock, DeviceSourceType } from '../../types/telemetry';
import { CapacityComparisonChart, DeviceTrendChart } from '../dashboard/DashboardCharts';

type SourceFilter = 'all' | DeviceSourceType;

const DEFAULT_DEVICE = 'TMP-BILIK-02';

const chip = (active: boolean) =>
  `min-h-[36px] cursor-pointer rounded-full border px-3.5 py-1.5 font-sans text-xs font-medium transition-colors ${
    active ? 'border-forest bg-forest text-white shadow-sm' : 'border-forest/15 bg-white text-ink-muted hover:bg-forest-mist hover:text-ink'
  }`;

/** Organik tab of the Tren page: graphs only (capacity comparison + trend of one point).
 *  Live monitoring (cards, KPIs, table of points) stays on the Organik 2D page. */
export const OrganikTrenPanel: React.FC = () => {
  const { devices, penampunganBays, wargaPoints } = useTelemetry();
  const [params, setParams] = useSearchParams();

  const sumberParam = params.get('sumber');
  const source: SourceFilter = sumberParam === 'tempat_penampungan' || sumberParam === 'lingkungan_warga' ? sumberParam : 'all';
  const blokParam = params.get('blok');
  const block: BayBlock | 'all' = source === 'tempat_penampungan' && (blokParam === 'A' || blokParam === 'B') ? blokParam : 'all';

  const setParam = (changes: Record<string, string | null>) => {
    const next = new URLSearchParams(params);
    Object.entries(changes).forEach(([k, v]) => (v === null ? next.delete(k) : next.set(k, v)));
    setParams(next, { replace: true });
  };

  const filtered = useMemo(
    () =>
      devices.filter((d) => {
        if (source !== 'all' && d.source_type !== source) return false;
        if (block !== 'all' && d.bay_block !== block) return false;
        return true;
      }),
    [devices, source, block]
  );

  const wanted = params.get('device') ?? DEFAULT_DEVICE;
  const selected = filtered.find((d) => d.device_code === wanted) ?? filtered[0];
  const filtersActive = source !== 'all' || block !== 'all';

  return (
    <div className="space-y-5 text-ink">
      <header>
        <h2 className="font-serif text-2xl font-semibold tracking-tight text-ink">
          Tren kapasitas <span className="italic font-normal text-forest">organik</span>
        </h2>
        <p className="mt-1.5 max-w-[68ch] text-sm leading-relaxed text-ink-muted">
          Grafik perbandingan kapasitas semua titik dan tren harian satu titik. Pemantauan rinci (kartu, status, ekspor) ada di halaman{' '}
          <b className="font-semibold text-ink">Organik 2D</b>.
        </p>
      </header>

      <section aria-label="Filter grafik organik" className="space-y-3 rounded-2xl border border-blueprint bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted">Sumber</span>
          {(
            [
              { id: 'all', label: `Semua (${devices.length})` },
              { id: 'tempat_penampungan', label: `Tempat Penampungan (${penampunganBays.length})` },
              { id: 'lingkungan_warga', label: `Lingkungan Warga (${wargaPoints.length})` }
            ] as const
          ).map((o) => (
            <button
              key={o.id}
              type="button"
              aria-pressed={source === o.id}
              className={chip(source === o.id)}
              onClick={() => setParam({ sumber: o.id === 'all' ? null : o.id, blok: null })}
            >
              {o.label}
            </button>
          ))}
        </div>

        {source === 'tempat_penampungan' && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted">Blok</span>
            {(['all', 'A', 'B'] as const).map((b) => (
              <button
                key={b}
                type="button"
                aria-pressed={block === b}
                className={chip(block === b)}
                onClick={() => setParam({ blok: b === 'all' ? null : b })}
              >
                {b === 'all' ? 'Semua blok' : `Blok ${b}`}
              </button>
            ))}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <label className="flex items-center gap-2">
            <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted">Titik</span>
            <select
              value={selected?.device_code ?? ''}
              onChange={(e) => setParam({ device: e.target.value })}
              disabled={filtered.length === 0}
              className="min-h-[36px] max-w-[260px] cursor-pointer rounded-full border border-forest/15 bg-white px-3 text-xs font-medium text-ink"
            >
              {filtered.map((d) => (
                <option key={d.device_code} value={d.device_code}>
                  {d.name}
                </option>
              ))}
            </select>
          </label>
          {filtersActive && (
            <button
              type="button"
              onClick={() => setParam({ sumber: null, blok: null })}
              className="min-h-[36px] cursor-pointer rounded-full px-3 text-xs font-medium text-forest hover:bg-forest-mist"
            >
              Atur ulang
            </button>
          )}
        </div>
      </section>

      {selected ? (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <CapacityComparisonChart
            devices={filtered}
            selectedCode={selected.device_code}
            onSelectDevice={(code) => setParam({ device: code })}
          />
          <DeviceTrendChart key={selected.device_code} device={selected} />
        </div>
      ) : (
        <p className="rounded-2xl border border-blueprint bg-white py-12 text-center text-sm text-ink-muted shadow-sm">
          Tidak ada titik yang cocok dengan filter ini.
        </p>
      )}
    </div>
  );
};
