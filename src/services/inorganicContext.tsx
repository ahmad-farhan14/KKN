import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import {
  INORGANIC_DEFAULT_LOCATION,
  type InorganicDailyAggregate,
  type InorganicLogEntry,
  type InorganicMonthlyAggregate
} from '../types/inorganic';

const STORAGE_KEY = 'komposter_pintar_inorganic_logs_v1';

const MONTH_SHORT_ID = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des'
];

const MONTH_FULL_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember'
];

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function getTodayDateString(): string {
  const now = new Date();
  return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
}

export function getMonthKeyFromDate(dateStr: string): string {
  return dateStr.slice(0, 7);
}

export function formatShortDateId(dateStr: string): string {
  const [, mStr, dStr] = dateStr.split('-');
  const mIdx = Math.max(0, Math.min(11, Number(mStr) - 1));
  return `${Number(dStr)} ${MONTH_SHORT_ID[mIdx]}`;
}

export function formatMonthShortId(monthKey: string): string {
  const [yStr, mStr] = monthKey.split('-');
  const mIdx = Math.max(0, Math.min(11, Number(mStr) - 1));
  return `${MONTH_SHORT_ID[mIdx]} ${yStr}`;
}

export function formatMonthFullId(monthKey: string): string {
  const [yStr, mStr] = monthKey.split('-');
  const mIdx = Math.max(0, Math.min(11, Number(mStr) - 1));
  return `${MONTH_FULL_ID[mIdx]} ${yStr}`;
}

function round1(v: number): number {
  return Math.round(v * 10) / 10;
}

/**
 * Generates realistic multi-month demo seed data anchored to the user's current month
 * so daily & monthly averages are immediately meaningful during KKN demos before Laravel DB connects.
 */
export function createSeedInorganicLogs(): InorganicLogEntry[] {
  const today = new Date();
  const curYear = today.getFullYear();
  const curMonth = today.getMonth(); // 0-indexed
  const curDay = today.getDate();

  const entries: InorganicLogEntry[] = [];
  let seq = 1;

  const pushEntry = (
    year: number,
    monthZeroIdx: number,
    day: number,
    weightKg: number,
    officer: string,
    notes: string
  ) => {
    const d = new Date(year, monthZeroIdx, day, 15, 30, 0);
    const dateStr = `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
    entries.push({
      id: `inorg-seed-${seq++}`,
      recorded_date: dateStr,
      weight_kg: round1(weightKg),
      location_name: INORGANIC_DEFAULT_LOCATION,
      recorded_by: officer,
      notes,
      created_at: d.toISOString()
    });
  };

  // Previous 5 months (realistic monthly totals ~240–340 kg/month across 10-12 recording days)
  const pastMonthConfigs = [
    { offset: -5, weights: [18.5, 22.0, 24.4, 19.8, 26.2, 21.5, 25.0, 23.1, 20.6, 27.4] },
    { offset: -4, weights: [21.2, 24.8, 27.5, 22.0, 25.6, 28.4, 23.9, 26.1, 24.5, 29.0] },
    { offset: -3, weights: [23.0, 26.4, 21.8, 29.2, 27.0, 24.6, 31.5, 25.8, 22.4, 28.6] },
    { offset: -2, weights: [25.4, 28.1, 24.0, 30.6, 27.8, 32.2, 26.5, 29.4, 23.7, 31.0] },
    { offset: -1, weights: [24.2, 29.5, 26.8, 33.4, 28.0, 25.6, 31.8, 27.2, 30.5, 29.0] }
  ];

  for (const cfg of pastMonthConfigs) {
    const ref = new Date(curYear, curMonth + cfg.offset, 1);
    const y = ref.getFullYear();
    const m = ref.getMonth();
    const sampleDays = [2, 5, 8, 11, 14, 17, 20, 23, 25, 27];
    cfg.weights.forEach((w, idx) => {
      pushEntry(
        y,
        m,
        sampleDays[idx],
        w,
        idx % 3 === 0 ? 'Admin KKN Organik' : 'Petugas Lapangan 01',
        idx % 2 === 0
          ? 'Penimbangan rutin anorganik di Bank Sampah'
          : 'Rekap setoran anorganik warga'
      );
    });
  }

  // Current month entries up to today so daily chart & today's KPI look live and accurate
  const currentWeights = [22.4, 27.8, 25.1, 31.6, 28.5, 24.0, 33.2, 26.7, 29.4, 23.8];
  const dayCount = Math.min(curDay, currentWeights.length);
  const startDay = Math.max(1, curDay - dayCount + 1);

  for (let i = 0; i < dayCount; i++) {
    const dayNum = startDay + i;
    const isToday = dayNum === curDay;
    pushEntry(
      curYear,
      curMonth,
      dayNum,
      currentWeights[i],
      i % 4 === 0 ? 'Admin KKN Organik' : 'Petugas Lapangan 01',
      isToday
        ? 'Penimbangan anorganik hari ini (Tempat Penampungan)'
        : 'Penimbangan rutin harian anorganik'
    );
  }

  return entries.sort((a, b) => {
    if (a.recorded_date !== b.recorded_date) return b.recorded_date.localeCompare(a.recorded_date);
    return b.created_at.localeCompare(a.created_at);
  });
}

function loadSavedLogs(): InorganicLogEntry[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createSeedInorganicLogs();
    const parsed = JSON.parse(raw) as InorganicLogEntry[];
    if (Array.isArray(parsed) && parsed.length > 0 && typeof parsed[0].recorded_date === 'string') {
      return parsed;
    }
    return createSeedInorganicLogs();
  } catch {
    return createSeedInorganicLogs();
  }
}

function saveLogs(logs: InorganicLogEntry[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(logs));
  } catch {
    // Ignore storage restriction
  }
}

export function computeMonthlyAggregates(logs: InorganicLogEntry[]): InorganicMonthlyAggregate[] {
  const monthMap = new Map<
    string,
    { total: number; days: Set<string>; count: number }
  >();

  for (const log of logs) {
    const key = getMonthKeyFromDate(log.recorded_date);
    const cur = monthMap.get(key) ?? { total: 0, days: new Set<string>(), count: 0 };
    cur.total += log.weight_kg;
    cur.days.add(log.recorded_date);
    cur.count += 1;
    monthMap.set(key, cur);
  }

  return Array.from(monthMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([monthKey, agg]) => {
      const recorded_days = agg.days.size;
      const total_weight_kg = round1(agg.total);
      const avg_daily_kg = recorded_days > 0 ? round1(agg.total / recorded_days) : 0;
      return {
        monthKey,
        shortLabel: formatMonthShortId(monthKey),
        fullLabel: formatMonthFullId(monthKey),
        total_weight_kg,
        recorded_days,
        avg_daily_kg,
        entry_count: agg.count
      };
    });
}

export function computeDailyAggregates(
  logs: InorganicLogEntry[],
  monthKey: string
): InorganicDailyAggregate[] {
  const dayMap = new Map<string, { total: number; count: number }>();

  for (const log of logs) {
    if (getMonthKeyFromDate(log.recorded_date) !== monthKey) continue;
    const cur = dayMap.get(log.recorded_date) ?? { total: 0, count: 0 };
    cur.total += log.weight_kg;
    cur.count += 1;
    dayMap.set(log.recorded_date, cur);
  }

  return Array.from(dayMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, agg]) => ({
      date,
      shortLabel: formatShortDateId(date),
      dayOfMonth: Number(date.slice(8, 10)),
      total_weight_kg: round1(agg.total),
      entry_count: agg.count
    }));
}

export interface AddInorganicInput {
  recordedDate: string;
  weightKg: number;
  notes?: string;
  recordedBy: string;
}

interface InorganicContextValue {
  logs: InorganicLogEntry[];
  monthlyAggregates: InorganicMonthlyAggregate[];
  overallMonthlyAvgKg: number;
  overallDailyAvgKg: number;
  todayTotalKg: number;
  currentMonthKey: string;
  addEntry: (input: AddInorganicInput) => InorganicLogEntry;
  deleteEntry: (id: string) => void;
  resetInorganicDemo: () => void;
  getDailyForMonth: (monthKey: string) => InorganicDailyAggregate[];
}

const InorganicContext = createContext<InorganicContextValue | null>(null);

export const InorganicProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [logs, setLogs] = useState<InorganicLogEntry[]>(() => loadSavedLogs());

  const currentMonthKey = getMonthKeyFromDate(getTodayDateString());

  const addEntry = useCallback((input: AddInorganicInput): InorganicLogEntry => {
    const newLog: InorganicLogEntry = {
      id: `inorg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      recorded_date: input.recordedDate,
      weight_kg: round1(Math.max(0, input.weightKg)),
      location_name: INORGANIC_DEFAULT_LOCATION,
      recorded_by: input.recordedBy,
      notes: input.notes?.trim() || null,
      created_at: new Date().toISOString()
    };

    setLogs((prev) => {
      const next = [newLog, ...prev].sort((a, b) => {
        if (a.recorded_date !== b.recorded_date) {
          return b.recorded_date.localeCompare(a.recorded_date);
        }
        return b.created_at.localeCompare(a.created_at);
      });
      saveLogs(next);
      return next;
    });

    return newLog;
  }, []);

  const deleteEntry = useCallback((id: string) => {
    setLogs((prev) => {
      const next = prev.filter((item) => item.id !== id);
      saveLogs(next);
      return next;
    });
  }, []);

  const resetInorganicDemo = useCallback(() => {
    const fresh = createSeedInorganicLogs();
    setLogs(fresh);
    saveLogs(fresh);
  }, []);

  const monthlyAggregates = useMemo(() => computeMonthlyAggregates(logs), [logs]);

  const overallMonthlyAvgKg = useMemo(() => {
    if (monthlyAggregates.length === 0) return 0;
    const sum = monthlyAggregates.reduce((acc, m) => acc + m.total_weight_kg, 0);
    return round1(sum / monthlyAggregates.length);
  }, [monthlyAggregates]);

  const overallDailyAvgKg = useMemo(() => {
    const dayTotals = new Map<string, number>();
    for (const log of logs) {
      dayTotals.set(log.recorded_date, (dayTotals.get(log.recorded_date) ?? 0) + log.weight_kg);
    }
    if (dayTotals.size === 0) return 0;
    let sum = 0;
    dayTotals.forEach((v) => {
      sum += v;
    });
    return round1(sum / dayTotals.size);
  }, [logs]);

  const todayTotalKg = useMemo(() => {
    const todayStr = getTodayDateString();
    const sum = logs
      .filter((l) => l.recorded_date === todayStr)
      .reduce((acc, l) => acc + l.weight_kg, 0);
    return round1(sum);
  }, [logs]);

  const getDailyForMonth = useCallback(
    (monthKey: string) => computeDailyAggregates(logs, monthKey),
    [logs]
  );

  const value = useMemo<InorganicContextValue>(
    () => ({
      logs,
      monthlyAggregates,
      overallMonthlyAvgKg,
      overallDailyAvgKg,
      todayTotalKg,
      currentMonthKey,
      addEntry,
      deleteEntry,
      resetInorganicDemo,
      getDailyForMonth
    }),
    [
      logs,
      monthlyAggregates,
      overallMonthlyAvgKg,
      overallDailyAvgKg,
      todayTotalKg,
      currentMonthKey,
      addEntry,
      deleteEntry,
      resetInorganicDemo,
      getDailyForMonth
    ]
  );

  return <InorganicContext.Provider value={value}>{children}</InorganicContext.Provider>;
};

export function useInorganic(): InorganicContextValue {
  const ctx = useContext(InorganicContext);
  if (!ctx) throw new Error('useInorganic must be used within InorganicProvider');
  return ctx;
}
