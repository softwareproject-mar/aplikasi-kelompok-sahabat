import { apiFetch, apiFetchBinary } from "../lib/apiClient";
import { unwrapApiResource } from "../lib/apiResource";

const basePath = "/anggota";
const importBasePath = "/import-anggota-firebird";

export interface AnggotaDto {
  NO_AGT: string;
  NAMA: string;
  ID_KS?: string | null;
  ID_KS_ASL?: string | null;
  TGL_MTS?: string | null;
  TGL_AKTIF?: string | null;
  TGL_JA?: string | null;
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

export async function getAnggotaList(params?: {
  page?: number;
  per_page?: number;
  search?: string;
  /** Filter server: anggota dengan ID_KS ini (untuk admin; role user ditimpa oleh MemberScope jika strict scope aktif). */
  idKs?: string;
}): Promise<PaginatedResponse<AnggotaDto>> {
  const sp = new URLSearchParams();
  if (params?.page) sp.set("page", String(params.page));
  if (params?.per_page) sp.set("per_page", String(params.per_page));
  if (params?.search) sp.set("search", params.search);
  const idKs = params?.idKs?.trim();
  if (idKs) sp.set("ID_KS", idKs);

  const path = sp.toString() ? `${basePath}?${sp.toString()}` : basePath;

  return apiFetch<PaginatedResponse<AnggotaDto>>(path, {
    method: "GET",
    auth: true,
  });
}

export async function getAnggotaDetail(noAgt: string): Promise<AnggotaDto> {
  const raw = await apiFetch<unknown>(`${basePath}/${encodeURIComponent(noAgt)}`, {
    method: "GET",
    auth: true,
  });
  return unwrapApiResource<AnggotaDto>(raw);
}

export interface CreateAnggotaPayload {
  noAnggota: string;
  nama?: string;
  idKS?: string;
  idKSAsal?: string;
  tanggalMTS?: string;
  tanggalAktif?: string;
  tanggalJA?: string;
}

export interface UpdateAnggotaPayload {
  nama?: string;
  idKS?: string;
  idKSAsal?: string;
  tanggalMTS?: string;
  tanggalAktif?: string;
  tanggalJA?: string;
}

export async function createAnggota(
  payload: CreateAnggotaPayload
): Promise<AnggotaDto> {
  const body = {
    NO_AGT: payload.noAnggota,
    NAMA: payload.nama ?? null,
    ID_KS: payload.idKS ?? null,
    ID_KS_ASL: payload.idKSAsal ?? null,
    TGL_MTS: payload.tanggalMTS ?? null,
    TGL_AKTIF: payload.tanggalAktif ?? null,
    TGL_JA: payload.tanggalJA ?? null,
  };

  const raw = await apiFetch<unknown>(basePath, {
    method: "POST",
    auth: true,
    body: JSON.stringify(body),
  });

  return unwrapApiResource<AnggotaDto>(raw);
}

export async function updateAnggota(
  noAgt: string,
  payload: UpdateAnggotaPayload
): Promise<AnggotaDto> {
  const body = {
    NAMA: payload.nama ?? null,
    ID_KS: payload.idKS ?? null,
    ID_KS_ASL: payload.idKSAsal ?? null,
    TGL_MTS: payload.tanggalMTS ?? null,
    TGL_AKTIF: payload.tanggalAktif ?? null,
    TGL_JA: payload.tanggalJA ?? null,
  };

  const raw = await apiFetch<unknown>(`${basePath}/${encodeURIComponent(noAgt)}`, {
    method: "PUT",
    auth: true,
    body: JSON.stringify(body),
  });

  return unwrapApiResource<AnggotaDto>(raw);
}

export async function deleteAnggota(noAgt: string): Promise<void> {
  await apiFetch<void>(`${basePath}/${encodeURIComponent(noAgt)}`, {
    method: "DELETE",
    auth: true,
  });
}

export async function exportAnggotaExcel(params?: {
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

export async function exportAnggotaPdf(params?: {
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

// Firebird import endpoints (disiapkan untuk integrasi lanjutan)
export async function searchFirebird(params?: { search?: string }) {
  const sp = new URLSearchParams();
  if (params?.search) sp.set("search", params.search);
  const path = sp.toString()
    ? `${importBasePath}?${sp.toString()}`
    : importBasePath;

  return apiFetch<{ data: any[] }>(path, {
    method: "GET",
    auth: true,
  });
}

export async function previewFirebird(noAgt: string) {
  return apiFetch<any>(`${importBasePath}/${encodeURIComponent(noAgt)}`, {
    method: "GET",
    auth: true,
  });
}

export async function importFirebird(payload: any) {
  return apiFetch<any>(importBasePath, {
    method: "POST",
    auth: true,
    body: JSON.stringify(payload),
  });
}

