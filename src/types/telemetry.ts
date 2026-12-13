export type DeviceSourceType = 'tempat_penampungan' | 'lingkungan_warga';

export type BayBlock = 'A' | 'B';

export type CapacityStatus = 'tersedia' | 'hampir_penuh' | 'penuh' | 'kosong';

export type CompostPhase = 'mesophilic' | 'thermophilic' | 'maturation' | 'idle';

export type InputSource = 'iot' | 'manual';

export type UserRole = 'admin' | 'petugas';

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  role: UserRole;
}

export type SimulatorScenario =
  | 'optimal_thermophilic'
  | 'dry_media'
  | 'high_gas'
  | 'ready_harvest'
  | 'warga_penuh';

export interface ExtraCompostTelemetry {
  compost_temp: number;
  ambient_temp: number;
  moisture: number;
  gas_ppm: number;
  fan_on: boolean;
  pump_on: boolean;
  auto_mode: boolean;
  phase: CompostPhase;
  batch_name: string;
  batch_day: number;
}

export interface TelemetryHistoryPoint {
  label: string;
  weight_kg: number;
  height_cm: number;
  capacity_percent: number;
}

export interface MonitoringLogEntry {
  id: string;
  device_code: string;
  device_name: string;
  source_type: DeviceSourceType;
  weight_kg: number;
  height_cm: number;
  capacity_percent: number;
  input_source: InputSource;
  recorded_by: string | null;
  notes: string | null;
  recorded_at: string;
}

/**
 * Unified telemetry contract aligned 1:1 with docs/PRD.md & docs/SDD.md (Jobs 1.02, 2.03, 4.02).
 * Mandatory fields: device_code, source_type, weight_kg, height_cm, capacity_percent, input_source, recorded_at.
 * Optional hardware additions live in extra_data without requiring MySQL schema rewrites.
 */
export interface OrganicDeviceTelemetry {
  id: number;
  device_code: string;
  name: string;
  source_type: DeviceSourceType;
  bay_number: number | null;
  bay_block: BayBlock | null;
  location_detail: string;
  max_height_cm: number;
  max_weight_kg: number;
  weight_kg: number;
  height_cm: number;
  capacity_percent: number;
  capacity_status: CapacityStatus;
  status_note: string;
  input_source: InputSource;
  last_recorded_by: string | null;
  last_notes: string | null;
  lid_open: boolean;
  online: boolean;
  recorded_at: string;
  extra_data: ExtraCompostTelemetry;
  history: TelemetryHistoryPoint[];
}

export const SOURCE_LABELS: Record<DeviceSourceType, string> = {
  tempat_penampungan: 'Tempat Penampungan',
  lingkungan_warga: 'Lingkungan Warga'
};

export const CAPACITY_STATUS_LABELS: Record<CapacityStatus, string> = {
  tersedia: 'Tersedia',
  hampir_penuh: 'Hampir Penuh',
  penuh: 'Penuh',
  kosong: 'Kosong'
};

export const INPUT_SOURCE_LABELS: Record<InputSource, string> = {
  iot: 'Sensor IoT',
  manual: 'Input Petugas'
};

export const PHASE_LABELS: Record<CompostPhase, string> = {
  mesophilic: 'Mesofilik (Awal)',
  thermophilic: 'Termofilik (Aktif)',
  maturation: 'Pematangan (Siap Panen)',
  idle: 'Kosong / Persiapan'
};

export const SCENARIO_PRESETS: Array<{
  id: SimulatorScenario;
  label: string;
  shortDesc: string;
}> = [
  {
    id: 'optimal_thermophilic',
    label: 'Normal 68%',
    shortDesc: 'Tinggi 54 cm (68%), berat 48 kg, fermentasi aktif stabil.'
  },
  {
    id: 'dry_media',
    label: 'Media Kering',
    shortDesc: 'Kelembapan turun 33%, nozzle EM4 menyala otomatis.'
  },
  {
    id: 'high_gas',
    label: 'Hampir Penuh 86%',
    shortDesc: 'Tumpukan naik 69 cm (86%), kipas aerasi menyala penuh.'
  },
  {
    id: 'ready_harvest',
    label: 'Siap Panen',
    shortDesc: 'Kompos matang menyusut ke 44%, suhu stabil 31°C.'
  }
];
