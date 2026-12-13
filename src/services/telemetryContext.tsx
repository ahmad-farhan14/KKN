import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState
} from 'react';
import type {
  MonitoringLogEntry,
  OrganicDeviceTelemetry,
  SimulatorScenario
} from '../types/telemetry';
import {
  addWasteLoad,
  applyDeviceScenario,
  computeCapacity,
  createInitialDevices,
  createInitialLogs,
  deriveCapacityStatus,
  stepDeviceTelemetry
} from './iotSimulator';

export interface ManualEntryPayload {
  deviceCode: string;
  weightKg: number;
  heightCm: number;
  notes?: string;
  recordedBy: string;
}

interface TelemetryContextValue {
  devices: OrganicDeviceTelemetry[];
  penampunganBays: OrganicDeviceTelemetry[];
  wargaPoints: OrganicDeviceTelemetry[];
  activityLogs: MonitoringLogEntry[];
  selectedBayNumber: number;
  selectedBay: OrganicDeviceTelemetry;
  isRunning: boolean;
  lastUpdated: Date;
  selectBay: (bayNumber: number) => void;
  toggleRunning: () => void;
  triggerScenario: (scenario: SimulatorScenario, deviceCode?: string) => void;
  toggleActuator: (actuator: 'fan_on' | 'pump_on') => void;
  submitManualEntry: (payload: ManualEntryPayload) => OrganicDeviceTelemetry | null;
  simulateWasteDeposit: (deviceCode: string, deltaKg: number) => void;
  emptyDevice: (
    deviceCode: string,
    recordedBy?: string,
    notes?: string
  ) => OrganicDeviceTelemetry | null;
  resetAllSimulation: () => void;
}

const TelemetryContext = createContext<TelemetryContextValue | null>(null);

export const TelemetryProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const initialSnapshot = useMemo(() => {
    const seedDevices = createInitialDevices();
    return {
      devices: seedDevices,
      logs: createInitialLogs(seedDevices)
    };
  }, []);

  const [devices, setDevices] = useState<OrganicDeviceTelemetry[]>(initialSnapshot.devices);
  const [activityLogs, setActivityLogs] = useState<MonitoringLogEntry[]>(initialSnapshot.logs);
  const [selectedBayNumber, setSelectedBayNumber] = useState<number>(2);
  const [isRunning, setIsRunning] = useState<boolean>(true);
  const [lastUpdated, setLastUpdated] = useState<Date>(() => new Date());

  const devicesRef = useRef<OrganicDeviceTelemetry[]>(devices);
  devicesRef.current = devices;

  useEffect(() => {
    if (!isRunning) return;
    const timer = window.setInterval(() => {
      if (document.hidden) return; // do not burn CPU/battery in background tabs
      setDevices((prev) => prev.map(stepDeviceTelemetry));
      setLastUpdated(new Date());
    }, 2500);
    return () => window.clearInterval(timer);
  }, [isRunning]);

  const selectBay = useCallback((bayNumber: number) => {
    setSelectedBayNumber(bayNumber);
  }, []);

  const toggleRunning = useCallback(() => {
    setIsRunning((v) => !v);
  }, []);

  const triggerScenario = useCallback(
    (scenario: SimulatorScenario, deviceCode?: string) => {
      setDevices((prev) =>
        prev.map((d) => {
          const match = deviceCode
            ? d.device_code === deviceCode
            : d.source_type === 'tempat_penampungan' && d.bay_number === selectedBayNumber;
          return match ? applyDeviceScenario(d, scenario) : d;
        })
      );
      setLastUpdated(new Date());
    },
    [selectedBayNumber]
  );

  const toggleActuator = useCallback(
    (actuator: 'fan_on' | 'pump_on') => {
      setDevices((prev) =>
        prev.map((d) => {
          if (d.source_type !== 'tempat_penampungan' || d.bay_number !== selectedBayNumber) {
            return d;
          }
          return {
            ...d,
            recorded_at: new Date().toISOString(),
            extra_data: {
              ...d.extra_data,
              auto_mode: false,
              [actuator]: !d.extra_data[actuator]
            }
          };
        })
      );
      setLastUpdated(new Date());
    },
    [selectedBayNumber]
  );

  const submitManualEntry = useCallback(
    (payload: ManualEntryPayload): OrganicDeviceTelemetry | null => {
      const target = devicesRef.current.find((d) => d.device_code === payload.deviceCode);
      if (!target) return null;

      const now = new Date().toISOString();
      const cleanNotes = payload.notes?.trim() || null;
      const clampedWeight =
        Math.round(Math.max(0, Math.min(target.max_weight_kg, payload.weightKg)) * 10) / 10;
      const clampedHeight =
        Math.round(Math.max(0, Math.min(target.max_height_cm, payload.heightCm)) * 10) / 10;
      const capacity_percent = computeCapacity(clampedHeight, target.max_height_cm);
      const lid_open = capacity_percent <= 8 && target.source_type === 'tempat_penampungan';
      const status = deriveCapacityStatus(capacity_percent, lid_open, target.source_type);

      const updatedDevice: OrganicDeviceTelemetry = {
        ...target,
        weight_kg: clampedWeight,
        height_cm: clampedHeight,
        capacity_percent,
        ...status,
        input_source: 'manual',
        last_recorded_by: payload.recordedBy,
        last_notes: cleanNotes,
        lid_open,
        recorded_at: now,
        history: [
          ...target.history.slice(0, -1),
          {
            label: 'Hari ini',
            weight_kg: clampedWeight,
            height_cm: clampedHeight,
            capacity_percent
          }
        ]
      };

      const logEntry: MonitoringLogEntry = {
        id: `log-manual-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        device_code: updatedDevice.device_code,
        device_name: updatedDevice.name,
        source_type: updatedDevice.source_type,
        weight_kg: updatedDevice.weight_kg,
        height_cm: updatedDevice.height_cm,
        capacity_percent: updatedDevice.capacity_percent,
        input_source: 'manual',
        recorded_by: payload.recordedBy,
        notes: cleanNotes,
        recorded_at: now
      };

      setDevices((prev) =>
        prev.map((d) => (d.device_code === payload.deviceCode ? updatedDevice : d))
      );
      setActivityLogs((prevLogs) => [logEntry, ...prevLogs.slice(0, 29)]);
      setLastUpdated(new Date());
      return updatedDevice;
    },
    []
  );

  const simulateWasteDeposit = useCallback((deviceCode: string, deltaKg: number) => {
    setDevices((prev) =>
      prev.map((d) => (d.device_code === deviceCode ? addWasteLoad(d, deltaKg) : d))
    );
    setLastUpdated(new Date());
  }, []);

  const emptyDevice = useCallback(
    (
      deviceCode: string,
      recordedBy?: string,
      notes?: string
    ): OrganicDeviceTelemetry | null => {
      const target = devicesRef.current.find((d) => d.device_code === deviceCode);
      if (!target) return null;

      const now = new Date().toISOString();
      const noteText = notes?.trim() || 'Pengosongan / panen dicatat oleh petugas';
      const isPenampungan = target.source_type === 'tempat_penampungan';

      const updatedDevice: OrganicDeviceTelemetry = {
        ...target,
        weight_kg: 0,
        height_cm: 0,
        capacity_percent: 0,
        capacity_status: isPenampungan ? 'kosong' : 'tersedia',
        status_note: isPenampungan
          ? 'Bilik baru saja dikosongkan dan siap menerima batch baru.'
          : 'Wadah warga sudah dikosongkan dan siap digunakan kembali.',
        input_source: 'manual',
        last_recorded_by: recordedBy ?? 'Petugas',
        last_notes: noteText,
        lid_open: isPenampungan,
        recorded_at: now,
        history: [
          ...target.history.slice(0, -1),
          { label: 'Hari ini', weight_kg: 0, height_cm: 0, capacity_percent: 0 }
        ]
      };

      const logEntry: MonitoringLogEntry = {
        id: `log-empty-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        device_code: target.device_code,
        device_name: target.name,
        source_type: target.source_type,
        weight_kg: 0,
        height_cm: 0,
        capacity_percent: 0,
        input_source: 'manual',
        recorded_by: recordedBy ?? 'Petugas',
        notes: noteText,
        recorded_at: now
      };

      setDevices((prev) => prev.map((d) => (d.device_code === deviceCode ? updatedDevice : d)));
      setActivityLogs((prevLogs) => [logEntry, ...prevLogs.slice(0, 29)]);
      setLastUpdated(new Date());
      return updatedDevice;
    },
    []
  );

  const resetAllSimulation = useCallback(() => {
    const fresh = createInitialDevices();
    setDevices(fresh);
    setActivityLogs(createInitialLogs(fresh));
    setLastUpdated(new Date());
  }, []);

  const penampunganBays = useMemo(
    () => devices.filter((d) => d.source_type === 'tempat_penampungan'),
    [devices]
  );

  const wargaPoints = useMemo(
    () => devices.filter((d) => d.source_type === 'lingkungan_warga'),
    [devices]
  );

  const selectedBay = useMemo(
    () => penampunganBays.find((b) => b.bay_number === selectedBayNumber) ?? penampunganBays[0],
    [penampunganBays, selectedBayNumber]
  );

  const value = useMemo<TelemetryContextValue>(
    () => ({
      devices,
      penampunganBays,
      wargaPoints,
      activityLogs,
      selectedBayNumber,
      selectedBay,
      isRunning,
      lastUpdated,
      selectBay,
      toggleRunning,
      triggerScenario,
      toggleActuator,
      submitManualEntry,
      simulateWasteDeposit,
      emptyDevice,
      resetAllSimulation
    }),
    [
      devices,
      penampunganBays,
      wargaPoints,
      activityLogs,
      selectedBayNumber,
      selectedBay,
      isRunning,
      lastUpdated,
      selectBay,
      toggleRunning,
      triggerScenario,
      toggleActuator,
      submitManualEntry,
      simulateWasteDeposit,
      emptyDevice,
      resetAllSimulation
    ]
  );

  return <TelemetryContext.Provider value={value}>{children}</TelemetryContext.Provider>;
};

export function useTelemetry(): TelemetryContextValue {
  const ctx = useContext(TelemetryContext);
  if (!ctx) throw new Error('useTelemetry must be used within TelemetryProvider');
  return ctx;
}
