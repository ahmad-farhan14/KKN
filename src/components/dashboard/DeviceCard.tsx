import React from 'react';
import {
  AlertTriangle,
  Box,
  CheckCircle2,
  Clock,
  Cpu,
  Home,
  UserCheck
} from 'lucide-react';
import {
  CAPACITY_STATUS_LABELS,
  INPUT_SOURCE_LABELS,
  SOURCE_LABELS,
  type OrganicDeviceTelemetry
} from '../../types/telemetry';
import { CapacityGauge } from './CapacityGauge';
import { useNow } from '../../hooks/useNow';
import {
  formatRelativeSeconds,
  formatTimeWib,
  getStatusBadgeClasses,
  isDeviceStale
} from '../../utils/deviceFormat';

/**
 * Owns its own 1-second clock, so only this tiny label re-renders every second
 * instead of the whole dashboard.
 */
const UpdatedAgo: React.FC<{ device: OrganicDeviceTelemetry }> = ({ device }) => {
  const nowMs = useNow(1000);
  if (isDeviceStale(device, nowMs)) {
    return (
        <span className="flex items-center gap-1 font-semibold tabular-nums text-red-700">
          <AlertTriangle className="h-3 w-3" />
          {device.online ? 'Data lama' : 'Perangkat offline'} · terakhir{' '}
          {formatRelativeSeconds(device.recorded_at, nowMs)}
        </span>
      );
    }
    return (
      <span className="flex items-center gap-1 tabular-nums">
        <Clock className="h-3 w-3 text-forest" />
        Diperbarui {formatRelativeSeconds(device.recorded_at, nowMs)} ·{' '}
        {formatTimeWib(device.recorded_at)} WIB
      </span>
    );
  };

  interface DeviceCardProps {
    device: OrganicDeviceTelemetry;
    isSelected: boolean;
    onSelect: (deviceCode: string) => void;
  }

  export const DeviceCard: React.FC<DeviceCardProps> = React.memo(
    ({ device: d, isSelected, onSelect }) => {
      const isPenampungan = d.source_type === 'tempat_penampungan';
      return (
      <article
        onClick={() => onSelect(d.device_code)}
        className={`flex cursor-pointer flex-col justify-between rounded-2xl border bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 ${
          isSelected
            ? 'border-forest ring-2 ring-forest/20'
            : 'border-blueprint hover:border-forest/45'
        }`}
      >
        {/* Header: Source Badge + Code + Status */}
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider ${
                isPenampungan
                  ? 'bg-forest-mist text-forest'
                  : 'bg-sky-50 text-sky-800'
              }`}
            >
              {isPenampungan ? (
                <Box className="h-3 w-3" />
              ) : (
                <Home className="h-3 w-3" />
              )}
              {SOURCE_LABELS[d.source_type]}
            </span>

            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold ${getStatusBadgeClasses(
                d.capacity_status
              )}`}
            >
              {d.capacity_status === 'penuh' || d.capacity_status === 'hampir_penuh' ? (
                <AlertTriangle className="h-3 w-3" />
              ) : (
                <CheckCircle2 className="h-3 w-3" />
              )}
              {CAPACITY_STATUS_LABELS[d.capacity_status]}
            </span>
          </div>

          <div className="mt-3 flex items-baseline justify-between gap-2">
            <h3 className="font-serif text-xl font-semibold text-ink">{d.name}</h3>
            <span className="font-mono text-[11px] text-ink-subtle">
              {d.device_code}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-ink-muted">{d.location_detail}</p>
        </div>

        {/* Body: Semi-Circular Height/Capacity Gauge + Weight Metric */}
        <div className="my-4 grid grid-cols-12 items-center gap-3 rounded-xl border border-blueprint/70 bg-canvas/70 p-3.5">
          <div className="col-span-6 flex flex-col items-center border-r border-blueprint/70 pr-2">
            <CapacityGauge
              percent={d.capacity_percent}
              heightCm={d.height_cm}
              maxHeightCm={d.max_height_cm}
              status={d.capacity_status}
              compact
            />
            <span className="mt-0.5 font-mono text-[10px] uppercase tracking-wider text-ink-muted">
              KETINGGIAN ISI
            </span>
          </div>

          <div className="col-span-6 pl-1">
            <span className="font-mono text-[10px] uppercase tracking-wider text-ink-muted">
              BERAT ORGANIK
            </span>
            <p className="mt-1 font-serif text-3xl font-semibold tabular-nums text-ink">
              {d.weight_kg.toFixed(1)}
              <span className="ml-1 font-mono text-xs font-normal text-ink-muted">
                kg
              </span>
            </p>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
              <div
                style={{
                  width: `${Math.min(100, (d.weight_kg / d.max_weight_kg) * 100)}%`
                }}
                className="h-full rounded-full bg-forest transition-all duration-500"
              />
            </div>
            <p className="mt-1 font-mono text-[10px] tabular-nums text-ink-muted">
              Acuan maks. {d.max_weight_kg} kg
            </p>
          </div>
        </div>

        {/* Footer: Friendly Status Note + Input Source + Last Updated Timestamp */}
        <div className="space-y-2 border-t border-blueprint/70 pt-3">
          <p className="text-xs leading-relaxed text-ink-muted">{d.status_note}</p>

          {d.input_source === 'manual' && d.last_notes && (
            <p className="rounded-lg border border-forest/15 bg-ivory/80 px-2.5 py-1.5 text-[11px] leading-relaxed text-ink-muted">
              Catatan petugas: “{d.last_notes}”
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
            <span
              className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-mono text-[10px] font-medium ${
                d.input_source === 'manual'
                  ? 'bg-forest-mist text-forest'
                  : 'bg-slate-100 text-slate-700'
              }`}
            >
              {d.input_source === 'manual' ? (
                <UserCheck className="h-3 w-3" />
              ) : (
                <Cpu className="h-3 w-3" />
              )}
              <span>
                {INPUT_SOURCE_LABELS[d.input_source]}
                {d.input_source === 'manual' && d.last_recorded_by
                  ? ` · ${d.last_recorded_by}`
                  : ''}
              </span>
            </span>

            {isPenampungan && (
              <span className="font-mono text-[10px] text-ink-subtle">
                {d.extra_data.compost_temp.toFixed(1)}°C ·{' '}
                {d.extra_data.moisture.toFixed(0)}%
              </span>
            )}
          </div>

          <div className="flex items-center justify-between pt-1 font-mono text-[10px] text-ink-muted">
            <UpdatedAgo device={d} />
            <span className="font-semibold text-forest">
              {isSelected ? 'Grafik Aktif' : 'Lihat Tren →'}
            </span>
          </div>
        </div>
      </article>
    );
  }
);

DeviceCard.displayName = 'DeviceCard';
