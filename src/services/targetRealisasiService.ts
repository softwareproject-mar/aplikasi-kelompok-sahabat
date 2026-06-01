import { apiFetch, apiFetchBinary } from "../lib/apiClient";

import { defaultTargetPeriodTglTgt } from "../app/lib/target/targetPeriod";

export const DEFAULT_TARGET_MONITORING_TGL_TGT = defaultTargetPeriodTglTgt();

export interface TargetRealisasiFieldDto {
  key: string;
  label: string;
  target: string | null;
  realisasi: string;
  persentase: number | null;
  status: "on_target" | "below_target" | "no_target";
}

export interface TargetRealisasiSummaryDto {
  id_kel: string;
  nama_kelompok: string;
  tgl_tgt?: string | null;
  period_year?: number | null;
  period_month?: number | null;
  tgl_baris_target?: string | null;
  jumlah_anggota: number;
  has_target?: boolean;
  fields?: TargetRealisasiFieldDto[];
  nominal_target: string | null;
  total_realisasi: string;
  persentase_pencapaian: number | null;
  status_target: "on_target" | "below_target" | "no_target";
}

export type TargetRealisasiKelompokDetailDto = Omit<
  TargetRealisasiSummaryDto,
  "has_target"
> & {
  tgl_tgt: string;
  period_year?: number | null;
  period_month?: number | null;
  fields: TargetRealisasiFieldDto[];
};

export async function getTargetRealisasiMe(): Promise<TargetRealisasiSummaryDto> {
  const res = await apiFetch<{ data: TargetRealisasiSummaryDto }>(
    "target-realisasi/me",
    { method: "GET", auth: true }
  );
  if (!res?.data) {
    throw new Error("Data tidak ditemukan.");
  }
  return res.data;
}

export async function getAdminTargetRealisasiSummary(): Promise<
  TargetRealisasiSummaryDto[]
> {
  const res = await apiFetch<{ data: TargetRealisasiSummaryDto[] }>(
    "admin/target-realisasi/summary",
    { method: "GET", auth: true }
  );
  return Array.isArray(res?.data) ? res.data : [];
}

export async function getAdminTargetRealisasiDetail(
  idKel: string,
  tglTgt?: string | null
): Promise<TargetRealisasiKelompokDetailDto> {
  const id = encodeURIComponent(idKel.trim());
  const t = tglTgt?.trim();
  const q =
    t !== undefined && t !== ""
      ? `?tgl_tgt=${encodeURIComponent(t)}`
      : "";
  const res = await apiFetch<{ data: TargetRealisasiKelompokDetailDto }>(
    `admin/target-realisasi/kelompok/${id}${q}`,
    { method: "GET", auth: true }
  );
  if (!res?.data) {
    throw new Error("Data tidak ditemukan.");
  }
  return res.data;
}

export async function putAdminTargetsForKelompok(
  idKel: string,
  targets: Record<string, number>,
  tglTgt?: string | null
): Promise<TargetRealisasiKelompokDetailDto> {
  const id = encodeURIComponent(idKel.trim());
  const body: { targets: Record<string, number>; tgl_tgt?: string } = {
    targets,
  };
  const t = tglTgt?.trim();
  if (t !== undefined && t !== "") {
    body.tgl_tgt = t;
  }
  const res = await apiFetch<{ data: TargetRealisasiKelompokDetailDto }>(
    `admin/target-realisasi/kelompok/${id}`,
    {
      method: "PUT",
      auth: true,
      body: JSON.stringify(body),
    }
  );
  if (!res?.data) {
    throw new Error("Gagal menyimpan target.");
  }
  return res.data;
}

/** @deprecated Pakai putAdminTargetsForKelompok({ STR_SP: nominal }) */
export async function putAdminTargetNominal(
  idKel: string,
  nominal: number
): Promise<TargetRealisasiKelompokDetailDto> {
  return putAdminTargetsForKelompok(idKel, { STR_SP: nominal }, null);
}

export async function exportTargetRealisasiExcel(): Promise<{
  blob: Blob;
  filename: string;
}> {
  return apiFetchBinary("admin/target-realisasi/export/excel", {
    method: "GET",
    auth: true,
  });
}

export async function exportTargetRealisasiPdf(): Promise<{
  blob: Blob;
  filename: string;
}> {
  return apiFetchBinary("admin/target-realisasi/export/pdf", {
    method: "GET",
    auth: true,
  });
}
