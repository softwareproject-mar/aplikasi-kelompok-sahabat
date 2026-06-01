const MONTH_NAMES_ID = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
] as const;

export function lastDayOfMonth(year: number, month: number): string {
  const d = new Date(Date.UTC(year, month, 0));
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function currentYearMonth(): { year: number; month: number } {
  const now = new Date();
  return { year: now.getFullYear(), month: now.getMonth() + 1 };
}

export function parseYearMonthFromTglTgt(
  tgl: string | null | undefined
): { year: number; month: number } | null {
  if (tgl == null || String(tgl).trim() === "") return null;
  const s = String(tgl).trim().slice(0, 10);
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]);
  if (!Number.isFinite(year) || !Number.isFinite(month) || month < 1 || month > 12) {
    return null;
  }
  return { year, month };
}

export function formatPeriodLabel(year: number, month: number): string {
  const name = MONTH_NAMES_ID[month - 1] ?? String(month);
  return `${name} ${year}`;
}

export function formatPeriodLabelFromTglTgt(tgl: string | null | undefined): string {
  const p = parseYearMonthFromTglTgt(tgl);
  if (!p) return tgl?.trim() ? String(tgl).trim() : "—";
  return formatPeriodLabel(p.year, p.month);
}

export function rowPeriodKey(row: {
  id_kel: string;
  period_year?: number | null;
  period_month?: number | null;
  tgl_tgt?: string | null;
}): string {
  if (row.period_year != null && row.period_month != null) {
    return `${row.id_kel}-${row.period_year}-${row.period_month}`;
  }
  const p = parseYearMonthFromTglTgt(row.tgl_tgt);
  if (p) return `${row.id_kel}-${p.year}-${p.month}`;
  return row.id_kel;
}

export function defaultTargetPeriodTglTgt(): string {
  const { year, month } = currentYearMonth();
  return lastDayOfMonth(year, month);
}
