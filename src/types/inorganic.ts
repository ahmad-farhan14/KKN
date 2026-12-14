export interface InorganicLogEntry {
  id: string;
  /** Date string in YYYY-MM-DD (local WIB date) */
  recorded_date: string;
  /** Weight in kilograms */
  weight_kg: number;
  /** Single primary location name */
  location_name: string;
  /** Officer/Admin who submitted the entry */
  recorded_by: string;
  /** Optional field note */
  notes: string | null;
  /** ISO timestamp when saved */
  created_at: string;
}

export interface InorganicDailyAggregate {
  /** YYYY-MM-DD */
  date: string;
  /** Short display label e.g. "14 Des" */
  shortLabel: string;
  /** Day number 1..31 */
  dayOfMonth: number;
  /** Total weight recorded on this date (kg) */
  total_weight_kg: number;
  /** Number of officer submissions on this date */
  entry_count: number;
}

export interface InorganicMonthlyAggregate {
  /** YYYY-MM */
  monthKey: string;
  /** Short month label e.g. "Des 2026" */
  shortLabel: string;
  /** Full month label e.g. "Desember 2026" */
  fullLabel: string;
  /** Total weight across all recorded days in this month (kg) */
  total_weight_kg: number;
  /** Count of distinct days that have at least one record */
  recorded_days: number;
  /** Average weight per recorded day in this month (kg/hari) */
  avg_daily_kg: number;
  /** Total submission count */
  entry_count: number;
}

export const INORGANIC_DEFAULT_LOCATION = 'Tempat Penampungan / Bank Sampah KKN';
