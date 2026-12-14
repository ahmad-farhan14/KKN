// Data layer for the "Tren" page. Reads public/data/tren.json, produced by
// analytics/analisis_tren.py. The JSON holds aggregates only (no names or emails).

export type Jenis = 'puncak' | 'akhir';

export interface TrenRow {
  bulan: string; // "2026-11"
  rw: string; // "RW 04"
  jenis: Jenis; // puncak = day with the largest generation, akhir = day 30
  hari: number;
  ukuran: string; // household-size group
  rumahTangga: number;
  jiwa: number;
  organikKg: number;
  residuKg: number;
}

export interface TrenQuality {
  file: string;
  bulan: string;
  rumah_tangga: number;
  residu_negatif_puncak: number;
  residu_negatif_akhir: number;
  koreksi_residu?: number; // residu values flipped from negative to positive in the source file
  kemungkinan_ganda: number;
}

export interface TrenData {
  meta: { dibuat: string; sumber: string[]; rumah_tangga: number };
  bulan: { kode: string; label: string }[];
  ukuran: string[];
  kualitas: TrenQuality[];
  baris: TrenRow[];
}

export interface TrenFilter {
  bulan: string; // 'semua' or a month code
  rw: string; // 'semua' or "RW 04"
}

export const JENIS_LABEL: Record<Jenis, string> = {
  puncak: 'Hari puncak',
  akhir: 'Hari ke-30'
};

export async function loadTrenData(signal?: AbortSignal): Promise<TrenData> {
  const res = await fetch('/data/tren.json', { signal });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return (await res.json()) as TrenData;
}

export const matches = (r: TrenRow, f: TrenFilter): boolean =>
  (f.bulan === 'semua' || r.bulan === f.bulan) && (f.rw === 'semua' || r.rw === f.rw);

export interface Totals {
  kk: number;
  jiwa: number;
  organik: number;
  residu: number;
}

const ZERO: Totals = { kk: 0, jiwa: 0, organik: 0, residu: 0 };

export function sumRows(rows: TrenRow[]): Totals {
  return rows.reduce<Totals>(
    (t, r) => ({
      kk: t.kk + r.rumahTangga,
      jiwa: t.jiwa + r.jiwa,
      organik: t.organik + r.organikKg,
      residu: t.residu + r.residuKg
    }),
    { ...ZERO }
  );
}

/** Totals for one measurement type. With several months it averages the monthly totals,
 *  so households are not counted once per month. */
export function monthlyAverage(rows: TrenRow[]): { totals: Totals; months: number } {
  const byMonth = new Map<string, TrenRow[]>();
  for (const r of rows) {
    const list = byMonth.get(r.bulan);
    if (list) list.push(r);
    else byMonth.set(r.bulan, [r]);
  }
  const n = byMonth.size;
  if (n === 0) return { totals: { ...ZERO }, months: 0 };
  const acc = { ...ZERO };
  byMonth.forEach((list) => {
    const t = sumRows(list);
    acc.kk += t.kk;
    acc.jiwa += t.jiwa;
    acc.organik += t.organik;
    acc.residu += t.residu;
  });
  return {
    totals: { kk: acc.kk / n, jiwa: acc.jiwa / n, organik: acc.organik / n, residu: acc.residu / n },
    months: n
  };
}

export const perJiwa = (t: Totals): number => (t.jiwa > 0 ? t.organik / t.jiwa : 0);

// ---------------------------------------------------------------- per RW
export interface RwStat {
  rw: string;
  kk: number;
  jiwa: number;
  organikAkhir: number;
  residuAkhir: number;
  perJiwaAkhir: number;
  perJiwaPuncak: number;
  changePct: number | null; // negative = decrease from the peak day to day 30
}

export function statsByRw(rows: TrenRow[]): RwStat[] {
  const rws = Array.from(new Set(rows.map((r) => r.rw))).sort();
  return rws.map((rw) => {
    const mine = rows.filter((r) => r.rw === rw);
    const akhir = monthlyAverage(mine.filter((r) => r.jenis === 'akhir')).totals;
    const puncakRows = mine.filter((r) => r.jenis === 'puncak');
    const puncakT = sumRows(puncakRows);
    const akhirAll = sumRows(mine.filter((r) => r.jenis === 'akhir'));
    const pj = perJiwa(akhirAll);
    const pp = perJiwa(puncakT);
    return {
      rw,
      kk: akhir.kk,
      jiwa: akhir.jiwa,
      organikAkhir: akhir.organik,
      residuAkhir: akhir.residu,
      perJiwaAkhir: pj,
      perJiwaPuncak: pp,
      changePct: pp > 0 ? ((pj - pp) / pp) * 100 : null
    };
  });
}

// ---------------------------------------------------------------- timeline
export interface TimelinePoint {
  key: string;
  bulan: string;
  hari: number;
  jenis: Jenis;
  perJiwa: number;
  kk: number;
  jiwa: number;
  rws: string[];
}

export function timeline(rows: TrenRow[]): TimelinePoint[] {
  const map = new Map<string, TrenRow[]>();
  for (const r of rows) {
    const k = `${r.bulan}|${String(r.hari).padStart(2, '0')}|${r.jenis}`;
    const list = map.get(k);
    if (list) list.push(r);
    else map.set(k, [r]);
  }
  return Array.from(map.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, list]) => {
      const t = sumRows(list);
      return {
        key,
        bulan: list[0].bulan,
        hari: list[0].hari,
        jenis: list[0].jenis,
        perJiwa: perJiwa(t),
        kk: t.kk,
        jiwa: t.jiwa,
        rws: Array.from(new Set(list.map((r) => r.rw))).sort()
      };
    });
}

// ---------------------------------------------------------------- household size
export function sizeDistribution(rows: TrenRow[], ukuran: string[]) {
  return ukuran.map((u) => {
    const mine = rows.filter((r) => r.ukuran === u);
    const { totals } = monthlyAverage(mine);
    return { ukuran: u, kk: totals.kk, jiwa: totals.jiwa };
  });
}

// ---------------------------------------------------------------- formatting
const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

export const monthShort = (code: string): string => MONTH_SHORT[Number(code.slice(5, 7)) - 1] ?? code;

export const dateLabel = (code: string, hari: number): string => `${hari} ${monthShort(code)}`;

export const fmt = (v: number, digits = 0): string =>
  v.toLocaleString('id-ID', { minimumFractionDigits: digits, maximumFractionDigits: digits });
