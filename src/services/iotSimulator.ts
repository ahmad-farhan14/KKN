import type {
  BayBlock,
  CapacityStatus,
  CompostPhase,
  ExtraCompostTelemetry,
  OrganicDeviceTelemetry,
  SimulatorScenario,
  TelemetryHistoryPoint
} from '../types/telemetry';

function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

function round1(v: number): number {
  return Math.round(v * 10) / 10;
}

export function computeCapacity(heightCm: number, maxHeightCm: number): number {
  if (maxHeightCm <= 0) return 0;
  return round1(clamp((heightCm / maxHeightCm) * 100, 0, 100));
}

export function deriveCapacityStatus(
  capacityPercent: number,
  lidOpen: boolean,
  sourceType: OrganicDeviceTelemetry['source_type']
): { capacity_status: CapacityStatus; status_note: string } {
  if (capacityPercent <= 8 && lidOpen) {
    return {
      capacity_status: 'kosong',
      status_note: 'Bilik dalam kondisi kosong dan terbuka untuk pengisian batch baru.'
    };
  }
  if (capacityPercent >= 90) {
    return {
      capacity_status: 'penuh',
      status_note:
        sourceType === 'lingkungan_warga'
          ? 'Wadah warga sudah penuh. Segera pindahkan ke Tempat Penampungan.'
          : 'Kapasitas bilik mencapai batas penuh. Arahkan sampah baru ke bilik tersedia.'
    };
  }
  if (capacityPercent >= 65) {
    return {
      capacity_status: 'hampir_penuh',
      status_note:
        sourceType === 'lingkungan_warga'
          ? 'Wadah warga hampir penuh, jadwalkan pengambilan ke penampungan.'
          : 'Bilik mulai padat, proses pengomposan berjalan aktif.'
    };
  }
  return {
    capacity_status: 'tersedia',
    status_note: 'Ruang masih lega dan siap menerima sampah organik.'
  };
}

function derivePhase(extra: Omit<ExtraCompostTelemetry, 'phase'>): CompostPhase {
  if (extra.batch_day === 0) return 'idle';
  if (extra.batch_day >= 22 && extra.compost_temp <= 36) return 'maturation';
  if (extra.compost_temp >= 45) return 'thermophilic';
  return 'mesophilic';
}

function makeInitialHistory(
  currentWeight: number,
  currentHeight: number,
  maxHeight: number
): TelemetryHistoryPoint[] {
  const days = ['H-6', 'H-5', 'H-4', 'H-3', 'H-2', 'Kemarin', 'Hari ini'];
  return days.map((label, idx) => {
    const ratio = 0.56 + (idx / (days.length - 1)) * 0.44;
    const wobble = idx === days.length - 1 ? 1 : 0.96 + ((idx * 17) % 9) * 0.01;
    const w = round1(Math.max(0, currentWeight * ratio * wobble));
    const h = round1(clamp(currentHeight * ratio * wobble, 0, maxHeight));
    return {
      label,
      weight_kg: w,
      height_cm: h,
      capacity_percent: computeCapacity(h, maxHeight)
    };
  });
}

export function createInitialDevices(): OrganicDeviceTelemetry[] {
  const now = new Date().toISOString();

  const rawSeeds: Array<{
    id: number;
    device_code: string;
    name: string;
    source_type: OrganicDeviceTelemetry['source_type'];
    bay_number: number | null;
    bay_block: BayBlock | null;
    location_detail: string;
    max_height_cm: number;
    max_weight_kg: number;
    weight_kg: number;
    height_cm: number;
    lid_open: boolean;
    extra: Omit<ExtraCompostTelemetry, 'phase'>;
  }> = [
    // === 12 BILIK TEMPAT PENAMPUNGAN (Blok A #1-#6 & Blok B #7-#12) ===
    {
      id: 1,
      device_code: 'TMP-BILIK-01',
      name: 'Bilik Komposter #1',
      source_type: 'tempat_penampungan',
      bay_number: 1,
      bay_block: 'A',
      location_detail: 'Tempat Penampungan · Blok A · Sekat 1',
      max_height_cm: 80,
      max_weight_kg: 100,
      weight_kg: 34.2,
      height_cm: 36.8,
      lid_open: false,
      extra: {
        compost_temp: 37.6,
        ambient_temp: 29.8,
        moisture: 55.2,
        gas_ppm: 122,
        fan_on: false,
        pump_on: false,
        auto_mode: true,
        batch_name: 'Batch #05 — Sayur & Sisa Dapur',
        batch_day: 4
      }
    },
    {
      id: 2,
      device_code: 'TMP-BILIK-02',
      name: 'Bilik Komposter #2',
      source_type: 'tempat_penampungan',
      bay_number: 2,
      bay_block: 'A',
      location_detail: 'Tempat Penampungan · Blok A · Sekat 2',
      max_height_cm: 80,
      max_weight_kg: 100,
      weight_kg: 52.6,
      height_cm: 57.6,
      lid_open: false,
      extra: {
        compost_temp: 54.8,
        ambient_temp: 30.1,
        moisture: 51.4,
        gas_ppm: 165,
        fan_on: true,
        pump_on: false,
        auto_mode: true,
        batch_name: 'Batch #04 — Limbah Pasar Organik',
        batch_day: 11
      }
    },
    {
      id: 3,
      device_code: 'TMP-BILIK-03',
      name: 'Bilik Komposter #3',
      source_type: 'tempat_penampungan',
      bay_number: 3,
      bay_block: 'A',
      location_detail: 'Tempat Penampungan · Blok A · Sekat 3',
      max_height_cm: 80,
      max_weight_kg: 100,
      weight_kg: 46.8,
      height_cm: 52.8,
      lid_open: false,
      extra: {
        compost_temp: 48.2,
        ambient_temp: 30.0,
        moisture: 34.5,
        gas_ppm: 138,
        fan_on: false,
        pump_on: true,
        auto_mode: true,
        batch_name: 'Batch #03 — Daun Kering & Rumput',
        batch_day: 14
      }
    },
    {
      id: 4,
      device_code: 'TMP-BILIK-04',
      name: 'Bilik Komposter #4',
      source_type: 'tempat_penampungan',
      bay_number: 4,
      bay_block: 'A',
      location_detail: 'Tempat Penampungan · Blok A · Sekat 4',
      max_height_cm: 80,
      max_weight_kg: 100,
      weight_kg: 74.4,
      height_cm: 73.6,
      lid_open: false,
      extra: {
        compost_temp: 58.1,
        ambient_temp: 30.2,
        moisture: 64.0,
        gas_ppm: 318,
        fan_on: true,
        pump_on: false,
        auto_mode: true,
        batch_name: 'Batch #02 — Limbah Basah RT 03',
        batch_day: 9
      }
    },
    {
      id: 5,
      device_code: 'TMP-BILIK-05',
      name: 'Bilik Komposter #5',
      source_type: 'tempat_penampungan',
      bay_number: 5,
      bay_block: 'A',
      location_detail: 'Tempat Penampungan · Blok A · Sekat 5',
      max_height_cm: 80,
      max_weight_kg: 100,
      weight_kg: 38.5,
      height_cm: 35.2,
      lid_open: false,
      extra: {
        compost_temp: 31.4,
        ambient_temp: 29.9,
        moisture: 44.8,
        gas_ppm: 78,
        fan_on: false,
        pump_on: false,
        auto_mode: true,
        batch_name: 'Batch #01 — Panen Perdana KKN',
        batch_day: 26
      }
    },
    {
      id: 6,
      device_code: 'TMP-BILIK-06',
      name: 'Bilik Komposter #6',
      source_type: 'tempat_penampungan',
      bay_number: 6,
      bay_block: 'A',
      location_detail: 'Tempat Penampungan · Blok A · Sekat 6',
      max_height_cm: 80,
      max_weight_kg: 100,
      weight_kg: 2.1,
      height_cm: 4.0,
      lid_open: true,
      extra: {
        compost_temp: 29.9,
        ambient_temp: 29.9,
        moisture: 18.0,
        gas_ppm: 38,
        fan_on: false,
        pump_on: false,
        auto_mode: true,
        batch_name: 'Kosong — Siap Batch #06',
        batch_day: 0
      }
    },
    // === BLOK B (#7-#12) ===
    {
      id: 7,
      device_code: 'TMP-BILIK-07',
      name: 'Bilik Komposter #7',
      source_type: 'tempat_penampungan',
      bay_number: 7,
      bay_block: 'B',
      location_detail: 'Tempat Penampungan · Blok B · Sekat 7',
      max_height_cm: 80,
      max_weight_kg: 100,
      weight_kg: 29.6,
      height_cm: 32.0,
      lid_open: false,
      extra: {
        compost_temp: 36.4,
        ambient_temp: 29.8,
        moisture: 52.8,
        gas_ppm: 108,
        fan_on: false,
        pump_on: false,
        auto_mode: true,
        batch_name: 'Batch #07 — Sisa Dapur RT 01',
        batch_day: 5
      }
    },
    {
      id: 8,
      device_code: 'TMP-BILIK-08',
      name: 'Bilik Komposter #8',
      source_type: 'tempat_penampungan',
      bay_number: 8,
      bay_block: 'B',
      location_detail: 'Tempat Penampungan · Blok B · Sekat 8',
      max_height_cm: 80,
      max_weight_kg: 100,
      weight_kg: 61.5,
      height_cm: 60.8,
      lid_open: false,
      extra: {
        compost_temp: 55.2,
        ambient_temp: 30.1,
        moisture: 54.0,
        gas_ppm: 188,
        fan_on: true,
        pump_on: false,
        auto_mode: true,
        batch_name: 'Batch #08 — Limbah Sayur Pasar',
        batch_day: 10
      }
    },
    {
      id: 9,
      device_code: 'TMP-BILIK-09',
      name: 'Bilik Komposter #9',
      source_type: 'tempat_penampungan',
      bay_number: 9,
      bay_block: 'B',
      location_detail: 'Tempat Penampungan · Blok B · Sekat 9',
      max_height_cm: 80,
      max_weight_kg: 100,
      weight_kg: 41.2,
      height_cm: 43.2,
      lid_open: false,
      extra: {
        compost_temp: 44.6,
        ambient_temp: 30.0,
        moisture: 49.5,
        gas_ppm: 132,
        fan_on: false,
        pump_on: false,
        auto_mode: true,
        batch_name: 'Batch #09 — Serasah & Potongan Rumput',
        batch_day: 8
      }
    },
    {
      id: 10,
      device_code: 'TMP-BILIK-10',
      name: 'Bilik Komposter #10',
      source_type: 'tempat_penampungan',
      bay_number: 10,
      bay_block: 'B',
      location_detail: 'Tempat Penampungan · Blok B · Sekat 10',
      max_height_cm: 80,
      max_weight_kg: 100,
      weight_kg: 78.2,
      height_cm: 74.4,
      lid_open: false,
      extra: {
        compost_temp: 59.4,
        ambient_temp: 30.2,
        moisture: 62.5,
        gas_ppm: 304,
        fan_on: true,
        pump_on: false,
        auto_mode: true,
        batch_name: 'Batch #10 — Limbah Basah Gabungan',
        batch_day: 12
      }
    },
    {
      id: 11,
      device_code: 'TMP-BILIK-11',
      name: 'Bilik Komposter #11',
      source_type: 'tempat_penampungan',
      bay_number: 11,
      bay_block: 'B',
      location_detail: 'Tempat Penampungan · Blok B · Sekat 11',
      max_height_cm: 80,
      max_weight_kg: 100,
      weight_kg: 33.6,
      height_cm: 32.0,
      lid_open: false,
      extra: {
        compost_temp: 32.1,
        ambient_temp: 29.9,
        moisture: 46.2,
        gas_ppm: 84,
        fan_on: false,
        pump_on: false,
        auto_mode: true,
        batch_name: 'Batch #11 — Pematangan Kompos',
        batch_day: 24
      }
    },
    {
      id: 12,
      device_code: 'TMP-BILIK-12',
      name: 'Bilik Komposter #12',
      source_type: 'tempat_penampungan',
      bay_number: 12,
      bay_block: 'B',
      location_detail: 'Tempat Penampungan · Blok B · Sekat 12',
      max_height_cm: 80,
      max_weight_kg: 100,
      weight_kg: 1.5,
      height_cm: 3.2,
      lid_open: true,
      extra: {
        compost_temp: 29.8,
        ambient_temp: 29.8,
        moisture: 19.0,
        gas_ppm: 36,
        fan_on: false,
        pump_on: false,
        auto_mode: true,
        batch_name: 'Kosong — Siap Batch #12',
        batch_day: 0
      }
    },

    // === 3 TITIK LINGKUNGAN WARGA (Job 2.03 & 4.02) ===
    {
      id: 13,
      device_code: 'WRG-TITIK-01',
      name: 'Titik Warga RT 01',
      source_type: 'lingkungan_warga',
      bay_number: null,
      bay_block: null,
      location_detail: 'Lingkungan Warga · Gang Melati RT 01',
      max_height_cm: 65,
      max_weight_kg: 45,
      weight_kg: 16.4,
      height_cm: 29.9,
      lid_open: false,
      extra: {
        compost_temp: 31.0,
        ambient_temp: 30.0,
        moisture: 48.0,
        gas_ppm: 64,
        fan_on: false,
        pump_on: false,
        auto_mode: true,
        batch_name: 'Pengumpulan Harian RT 01',
        batch_day: 2
      }
    },
    {
      id: 14,
      device_code: 'WRG-TITIK-02',
      name: 'Titik Warga RT 02',
      source_type: 'lingkungan_warga',
      bay_number: null,
      bay_block: null,
      location_detail: 'Lingkungan Warga · Dekat Pos Ronda RT 02',
      max_height_cm: 65,
      max_weight_kg: 45,
      weight_kg: 33.8,
      height_cm: 53.3,
      lid_open: false,
      extra: {
        compost_temp: 33.2,
        ambient_temp: 30.1,
        moisture: 54.0,
        gas_ppm: 92,
        fan_on: false,
        pump_on: false,
        auto_mode: true,
        batch_name: 'Pengumpulan Harian RT 02',
        batch_day: 3
      }
    },
    {
      id: 15,
      device_code: 'WRG-TITIK-03',
      name: 'Titik Warga RT 03',
      source_type: 'lingkungan_warga',
      bay_number: null,
      bay_block: null,
      location_detail: 'Lingkungan Warga · Area Balai Warga RT 03',
      max_height_cm: 65,
      max_weight_kg: 45,
      weight_kg: 39.2,
      height_cm: 59.8,
      lid_open: false,
      extra: {
        compost_temp: 34.4,
        ambient_temp: 30.0,
        moisture: 57.5,
        gas_ppm: 110,
        fan_on: false,
        pump_on: false,
        auto_mode: true,
        batch_name: 'Pengumpulan Harian RT 03',
        batch_day: 3
      }
    }
  ];

  return rawSeeds.map((seed) => {
    const capacity_percent = computeCapacity(seed.height_cm, seed.max_height_cm);
    const status = deriveCapacityStatus(capacity_percent, seed.lid_open, seed.source_type);
    const extra_data: ExtraCompostTelemetry = {
      ...seed.extra,
      phase: derivePhase(seed.extra)
    };
    return {
      id: seed.id,
      device_code: seed.device_code,
      name: seed.name,
      source_type: seed.source_type,
      bay_number: seed.bay_number,
      bay_block: seed.bay_block,
      location_detail: seed.location_detail,
      max_height_cm: seed.max_height_cm,
      max_weight_kg: seed.max_weight_kg,
      weight_kg: seed.weight_kg,
      height_cm: seed.height_cm,
      capacity_percent,
      ...status,
      input_source: (seed.device_code === 'WRG-TITIK-02' ? 'manual' : 'iot') as 'iot' | 'manual',
      last_recorded_by: seed.device_code === 'WRG-TITIK-02' ? 'Petugas Lapangan 01' : null,
      last_notes:
        seed.device_code === 'WRG-TITIK-02'
          ? 'Pengecekan rutin wadah warga RT 02 sebelum pengangkutan'
          : null,
      lid_open: seed.lid_open,
      online: true,
      recorded_at: now,
      extra_data,
      history: makeInitialHistory(seed.weight_kg, seed.height_cm, seed.max_height_cm)
    };
  });
}

export function createInitialLogs(devices: OrganicDeviceTelemetry[]) {
  const now = Date.now();
  const findByCode = (code: string) => devices.find((d) => d.device_code === code) ?? devices[0];
  const bilik2 = findByCode('TMP-BILIK-02');
  const warga2 = findByCode('WRG-TITIK-02');
  const bilik10 = findByCode('TMP-BILIK-10');
  const bilik4 = findByCode('TMP-BILIK-04');

  return [
    {
      id: 'log-init-1',
      device_code: bilik2.device_code,
      device_name: bilik2.name,
      source_type: bilik2.source_type,
      weight_kg: bilik2.weight_kg,
      height_cm: bilik2.height_cm,
      capacity_percent: bilik2.capacity_percent,
      input_source: 'iot' as const,
      recorded_by: null,
      notes: 'Pembaruan otomatis sensor ESP32 (Blok A)',
      recorded_at: new Date(now - 45_000).toISOString()
    },
    {
      id: 'log-init-2',
      device_code: warga2.device_code,
      device_name: warga2.name,
      source_type: warga2.source_type,
      weight_kg: warga2.weight_kg,
      height_cm: warga2.height_cm,
      capacity_percent: warga2.capacity_percent,
      input_source: 'manual' as const,
      recorded_by: 'Petugas Lapangan 01',
      notes: 'Pengecekan rutin wadah warga RT 02 sebelum pengangkutan',
      recorded_at: new Date(now - 6 * 60_000).toISOString()
    },
    {
      id: 'log-init-3',
      device_code: bilik10.device_code,
      device_name: bilik10.name,
      source_type: bilik10.source_type,
      weight_kg: bilik10.weight_kg,
      height_cm: bilik10.height_cm,
      capacity_percent: bilik10.capacity_percent,
      input_source: 'iot' as const,
      recorded_by: null,
      notes: 'Peringatan kapasitas Blok B mencapai batas penuh',
      recorded_at: new Date(now - 10 * 60_000).toISOString()
    },
    {
      id: 'log-init-4',
      device_code: bilik4.device_code,
      device_name: bilik4.name,
      source_type: bilik4.source_type,
      weight_kg: bilik4.weight_kg,
      height_cm: bilik4.height_cm,
      capacity_percent: bilik4.capacity_percent,
      input_source: 'iot' as const,
      recorded_by: null,
      notes: 'Peringatan kapasitas Blok A mendekati penuh',
      recorded_at: new Date(now - 14 * 60_000).toISOString()
    }
  ];
}

export function stepDeviceTelemetry(device: OrganicDeviceTelemetry): OrganicDeviceTelemetry {
  // Preserve officer manual readings without random sensor jitter
  if (device.input_source === 'manual') {
    return device;
  }

  const now = new Date().toISOString();
  if (device.capacity_status === 'kosong') {
    return { ...device, recorded_at: now };
  }

  // Gentle realistic drift in weight & height (load cell + ultrasonic jitter/gradual fill)
  const weightDelta = (Math.random() - 0.44) * 0.35;
  const heightDelta = (Math.random() - 0.45) * 0.45;
  const nextWeight = round1(clamp(device.weight_kg + weightDelta, 1, device.max_weight_kg));
  const nextHeight = round1(clamp(device.height_cm + heightDelta, 2, device.max_height_cm));
  const nextCap = computeCapacity(nextHeight, device.max_height_cm);

  const ex = device.extra_data;
  const nextTemp = round1(clamp(ex.compost_temp + (Math.random() - 0.5) * 0.35, 28, 68));
  const nextMoisture = round1(
    clamp(ex.moisture + (Math.random() - 0.5) * 0.45 + (ex.pump_on ? 0.3 : -0.03), 25, 76)
  );
  const nextGas = Math.round(clamp(ex.gas_ppm + (Math.random() - 0.5) * 7 + (ex.fan_on ? -2 : 1.5), 40, 420));

  let fan_on = ex.fan_on;
  let pump_on = ex.pump_on;
  if (ex.auto_mode && device.source_type === 'tempat_penampungan') {
    if (nextGas >= 260 || nextTemp >= 53 || nextCap >= 85) fan_on = true;
    else if (nextGas < 150 && nextTemp < 48 && nextCap < 75) fan_on = false;

    if (nextMoisture < 40) pump_on = true;
    else if (nextMoisture > 54) pump_on = false;
  }

  const nextExtraBase = {
    ...ex,
    compost_temp: nextTemp,
    ambient_temp: round1(clamp(ex.ambient_temp + (Math.random() - 0.5) * 0.12, 27.5, 33.5)),
    moisture: nextMoisture,
    gas_ppm: nextGas,
    fan_on,
    pump_on
  };

  const status = deriveCapacityStatus(nextCap, device.lid_open, device.source_type);
  const nextHistory = [
    ...device.history.slice(0, -1),
    {
      label: 'Hari ini',
      weight_kg: nextWeight,
      height_cm: nextHeight,
      capacity_percent: nextCap
    }
  ];

  return {
    ...device,
    weight_kg: nextWeight,
    height_cm: nextHeight,
    capacity_percent: nextCap,
    ...status,
    recorded_at: now,
    extra_data: {
      ...nextExtraBase,
      phase: derivePhase(nextExtraBase)
    },
    history: nextHistory
  };
}

export function applyDeviceScenario(
  device: OrganicDeviceTelemetry,
  scenario: SimulatorScenario
): OrganicDeviceTelemetry {
  const now = new Date().toISOString();
  let weight_kg = device.weight_kg;
  let height_cm = device.height_cm;
  let lid_open = false;
  let extraBase = { ...device.extra_data };

  if (scenario === 'optimal_thermophilic') {
    weight_kg = round1(device.max_weight_kg * 0.54);
    height_cm = round1(device.max_height_cm * 0.68);
    extraBase = {
      ...extraBase,
      batch_day: Math.max(11, extraBase.batch_day || 11),
      compost_temp: 54.8,
      moisture: 52.0,
      gas_ppm: 162,
      fan_on: true,
      pump_on: false,
      auto_mode: true
    };
  } else if (scenario === 'dry_media') {
    weight_kg = round1(device.max_weight_kg * 0.45);
    height_cm = round1(device.max_height_cm * 0.62);
    extraBase = {
      ...extraBase,
      batch_day: Math.max(12, extraBase.batch_day || 12),
      compost_temp: 46.5,
      moisture: 33.2,
      gas_ppm: 135,
      fan_on: false,
      pump_on: true,
      auto_mode: true
    };
  } else if (scenario === 'high_gas') {
    weight_kg = round1(device.max_weight_kg * 0.78);
    height_cm = round1(device.max_height_cm * 0.86);
    extraBase = {
      ...extraBase,
      batch_day: Math.max(9, extraBase.batch_day || 9),
      compost_temp: 60.2,
      moisture: 65.5,
      gas_ppm: 342,
      fan_on: true,
      pump_on: false,
      auto_mode: true
    };
  } else if (scenario === 'warga_penuh') {
    weight_kg = round1(device.max_weight_kg * 0.92);
    height_cm = round1(device.max_height_cm * 0.94);
    extraBase = {
      ...extraBase,
      compost_temp: 35.1,
      moisture: 59.0,
      gas_ppm: 145
    };
  } else {
    // ready_harvest
    weight_kg = round1(device.max_weight_kg * 0.38);
    height_cm = round1(device.max_height_cm * 0.44);
    extraBase = {
      ...extraBase,
      batch_day: 26,
      compost_temp: 31.2,
      moisture: 45.0,
      gas_ppm: 76,
      fan_on: false,
      pump_on: false,
      auto_mode: true
    };
  }

  const capacity_percent = computeCapacity(height_cm, device.max_height_cm);
  const status = deriveCapacityStatus(capacity_percent, lid_open, device.source_type);

  return {
    ...device,
    weight_kg,
    height_cm,
    capacity_percent,
    ...status,
    lid_open,
    recorded_at: now,
    extra_data: {
      ...extraBase,
      phase: derivePhase(extraBase)
    },
    history: [
      ...device.history.slice(0, -1),
      {
        label: 'Hari ini',
        weight_kg,
        height_cm,
        capacity_percent
      }
    ]
  };
}

export function addWasteLoad(
  device: OrganicDeviceTelemetry,
  deltaKg: number
): OrganicDeviceTelemetry {
  const now = new Date().toISOString();
  const nextWeight = round1(clamp(device.weight_kg + deltaKg, 0, device.max_weight_kg));
  const heightPerKg = (device.max_height_cm / device.max_weight_kg) * 0.95;
  const nextHeight = round1(clamp(device.height_cm + deltaKg * heightPerKg, 2, device.max_height_cm));
  const nextCap = computeCapacity(nextHeight, device.max_height_cm);
  const lid_open = nextCap <= 6 ? device.lid_open : false;
  const status = deriveCapacityStatus(nextCap, lid_open, device.source_type);

  return {
    ...device,
    weight_kg: nextWeight,
    height_cm: nextHeight,
    capacity_percent: nextCap,
    ...status,
    lid_open,
    recorded_at: now,
    history: [
      ...device.history.slice(0, -1),
      {
        label: 'Hari ini',
        weight_kg: nextWeight,
        height_cm: nextHeight,
        capacity_percent: nextCap
      }
    ]
  };
}

export function buildElektroSamplePayload(device: OrganicDeviceTelemetry): Record<string, unknown> {
  return {
    device_code: device.device_code,
    weight_kg: device.weight_kg,
    height_cm: device.height_cm,
    input_source: device.input_source,
    recorded_at: device.recorded_at,
    extra_data: {
      temp_c: device.extra_data.compost_temp,
      moisture_pct: device.extra_data.moisture,
      gas_ppm: device.extra_data.gas_ppm
    }
  };
}
