import type { CapacityStatus, OrganicDeviceTelemetry } from '../types/telemetry';

/** A device that has not reported for this long is flagged as stale/offline. */
export const STALE_AFTER_SEC = 120;

export function formatTimeWib(iso: string): string {
  return new Date(iso).toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  });
}

export function formatRelativeSeconds(iso: string, nowMs: number): string {
  const diffSec = Math.max(0, Math.round((nowMs - new Date(iso).getTime()) / 1000));
  if (diffSec < 3) return 'Baru saja';
  if (diffSec < 60) return `${diffSec} dtk lalu`;
  const mins = Math.floor(diffSec / 60);
  return `${mins} mnt lalu`;
}

export function getStatusBadgeClasses(status: CapacityStatus): string {
  if (status === 'tersedia') return 'border-emerald-200 bg-emerald-50 text-emerald-800';
  if (status === 'hampir_penuh') return 'border-amber-200 bg-amber-50 text-amber-800';
  if (status === 'penuh') return 'border-red-200 bg-red-50 text-red-800';
  return 'border-slate-200 bg-slate-100 text-slate-700';
}

/** True when the device is offline or has not sent data for STALE_AFTER_SEC. */
export function isDeviceStale(
  device: Pick<OrganicDeviceTelemetry, 'online' | 'recorded_at'>,
  nowMs: number
): boolean {
  const ageSec = (nowMs - new Date(device.recorded_at).getTime()) / 1000;
  return !device.online || ageSec > STALE_AFTER_SEC;
}
