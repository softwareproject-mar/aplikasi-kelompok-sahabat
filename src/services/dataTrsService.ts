import { apiFetch, apiFetchBinary } from "../lib/apiClient";

const basePath = "/data-trs";

export interface DataTrsDto {
  id?: number | string | null;
  NO_AGT: string | null;
  STR_SP: string | null;
  STR_SW: string | null;
  STR_SKA: string | null;
  STR_SRI: string | null;
  STR_SDK: string | null;
  STR_PJM: string | null;
  STR_BNG: string | null;
  PJM_BARU: string | null;
  STR_SHR: string | null;
  STR_SBJ: string | null;
  STR_SJP: string | null;
  STR_SPD: string | null;
  STR_SRY: string | null;
  STR_SMD: string | null;
  TGL_LAP: string | null;
  [key: string]: unknown;
}

interface PaginatedResponse<T> {
  data: T[];
  meta?: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
}

export interface DataTrsItem {
  id: string;
  noAnggota: string;
  tanggalLaporan?: string;
  // ringkasan beberapa kolom penting untuk tampilan
  saldoPokok?: string;
  saldoWajib?: string;
  pinjaman?: string;
  bunga?: string;
}

export interface DataTrsListResult {
  items: DataTrsItem[];
  meta?: PaginatedResponse<DataTrsDto>["meta"];
}

function mapDtoToItem(dto: DataTrsDto): DataTrsItem {
  const noAnggota = dto.NO_AGT ?? "";
  const recordId =
    dto.id !== undefined && dto.id !== null && String(dto.id) !== ""
      ? String(dto.id)
      : noAnggota;

  return {
    id: recordId,
    noAnggota,
    tanggalLaporan: dto.TGL_LAP ?? undefined,
    saldoPokok: dto.STR_SP ?? undefined,
    saldoWajib: dto.STR_SW ?? undefined,
    pinjaman: dto.STR_PJM ?? undefined,
    bunga: dto.STR_BNG ?? undefined,
  };
}

export async function getDataTrsList(params?: {
  page?: number;
  per_page?: number;
  NO_AGT?: string;
  search?: string;
}): Promise<DataTrsListResult> {
  const sp = new URLSearchParams();
  sp.set("page", String(params?.page ?? 1));
  sp.set("per_page", String(params?.per_page ?? 20));
  if (params?.NO_AGT) sp.set("NO_AGT", params.NO_AGT);
  if (params?.search?.trim()) sp.set("search", params.search.trim());

  const path = `${basePath}?${sp.toString()}`;

  const response = await apiFetch<PaginatedResponse<DataTrsDto>>(path, {
    method: "GET",
    auth: true,
  });

  return {
    items: response.data.map(mapDtoToItem),
    meta: response.meta,
  };
}

export async function exportDataTrsExcel(params?: {
  search?: string;
  limit?: number;
}): Promise<{ blob: Blob; filename: string }> {
  const sp = new URLSearchParams();
  if (params?.search) sp.set("search", params.search);
  if (params?.limit != null) sp.set("limit", String(params.limit));
  const q = sp.toString();
  const path = `${basePath}/export/excel${q ? `?${q}` : ""}`;
  return apiFetchBinary(path.replace(/^\/+/, ""), { method: "GET", auth: true });
}

export async function exportDataTrsPdf(params?: {
  search?: string;
  limit?: number;
}): Promise<{ blob: Blob; filename: string }> {
  const sp = new URLSearchParams();
  if (params?.search) sp.set("search", params.search);
  if (params?.limit != null) sp.set("limit", String(params.limit));
  const q = sp.toString();
  const path = `${basePath}/export/pdf${q ? `?${q}` : ""}`;
  return apiFetchBinary(path.replace(/^\/+/, ""), { method: "GET", auth: true });
}

