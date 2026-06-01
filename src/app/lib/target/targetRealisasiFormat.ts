import type { TargetRealisasiFieldDto } from "../../services/targetRealisasiService";
import {
  TargetRealisasiFieldTableTitles,
  type TargetRealisasiFieldKey,
} from "../../constants/targetRealisasiFields";

/** Untuk input type="date" — hindari string ISO penuh yang bikin value tidak valid. */
export function toDateInputValue(value: string | null | undefined): string {
  if (value == null || String(value).trim() === "") return "";
  const s = String(value).trim();
  const m = s.match(/^(\d{4}-\d{2}-\d{2})/);
  if (m) return m[1];
  const d = new Date(s.length <= 10 ? `${s}T12:00:00` : s);
  if (!Number.isFinite(d.getTime())) return "";
  const y = d.getUTCFullYear();
  const mo = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${mo}-${day}`;
}

/**
 * Format tanggal tampilan — tanpa `dateStyle` (banyak WebView Android lama tidak mendukung
 * dan bisa melempar RangeError → layar putih di Capacitor).
 */
export function formatTglTgt(value: string | null | undefined): string {
  if (value == null || String(value).trim() === "") return "—";
  const s = String(value).trim();
  const d = new Date(s.length <= 10 ? `${s}T12:00:00` : s);
  if (!Number.isFinite(d.getTime())) return s;
  try {
    return new Intl.DateTimeFormat("id-ID", {
      year: "numeric",
      month: "long",
      day: "numeric",
      timeZone: "UTC",
    }).format(d);
  } catch {
    try {
      return d.toLocaleDateString("id-ID", { timeZone: "UTC" });
    } catch {
      return toDateInputValue(s) || s;
    }
  }
}

export function formatFieldCell(key: string, value: string | null | undefined): string {
  if (value == null || String(value).trim() === "") return "—";
  if (key === "JLH_AGT_BR") {
    const n = Number(String(value).replace(/,/g, ""));
    return Number.isFinite(n) ? String(Math.round(n)) : "—";
  }
  const n = Number(String(value).replace(/,/g, ""));
  if (!Number.isFinite(n)) return "—";
  try {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(n);
  } catch {
    return `Rp${Math.round(n).toLocaleString("id-ID")}`;
  }
}

export function formatJlhCompact(f: TargetRealisasiFieldDto | undefined): string {
  const t = formatFieldCell("JLH_AGT_BR", f?.target ?? null);
  const r = formatFieldCell("JLH_AGT_BR", f?.realisasi);
  if (t === "—" && r === "—") return "—";
  if (t === "—") return r;
  if (r === "—") return t;
  return `${t} / ${r}`;
}

export function fieldTitle(key: TargetRealisasiFieldKey): string {
  return TargetRealisasiFieldTableTitles[key] ?? key;
}

export function normalizeFields(
  fields: unknown
): TargetRealisasiFieldDto[] {
  if (!Array.isArray(fields)) return [];
  return fields.filter(
    (f): f is TargetRealisasiFieldDto =>
      f != null && typeof f === "object" && typeof (f as TargetRealisasiFieldDto).key === "string"
  );
}

export function getField(
  fields: TargetRealisasiFieldDto[] | undefined,
  key: TargetRealisasiFieldKey
): TargetRealisasiFieldDto | undefined {
  const list = Array.isArray(fields) ? fields : [];
  return list.find((f) => f.key === key);
}

export function statusLabel(
  status: "on_target" | "below_target" | "no_target"
): string {
  if (status === "on_target") return "On target";
  if (status === "below_target") return "Di bawah target";
  return "Tanpa target";
}
