import { apiFetch, apiFetchBinary } from "../lib/apiClient";
import { toSafeClientId, unwrapApiResource } from "../lib/apiResource";

const basePath = "/kel-sah";

export interface KelSahDto {
  ID_KEL: string;
  NAMA_KEL?: string;
  ID_KETUA?: string | null;
  ID_SEK?: string | null;
  ID_LO?: string | null;
  ID_AO?: string | null;
  ALAMAT?: string | null;
  STAT?: string | null;
  TGL_STAT?: string | null;
  ID_PENGELOLA?: string | null;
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

export interface KelSahItem {
  id: string;
  idKelompok: string;
  namaKelompok: string;
  idKetua: string;
  idSekretaris: string;
  idLO: string;
  idAO: string;
  alamat: string;
  status: string;
  tanggalStatus: string;
  idPengelola: string;
}

export interface KelSahListResult {
  items: KelSahItem[];
  meta?: PaginatedResponse<KelSahDto>["meta"];
}

export interface KelSahCreatePayload {
  idKelompok?: string;
  namaKelompok?: string;
  idKetua?: string;
  idSekretaris?: string;
  idLO?: string;
  idAO?: string;
  alamat?: string;
  status?: string;
  tanggalStatus?: string;
  idPengelola?: string;
}

export interface KelSahUpdatePayload extends KelSahCreatePayload {}

function mapDtoToKelSahItem(dto: KelSahDto): KelSahItem {
  const idKelompok = String(dto.ID_KEL ?? "");
  const idKetua = String(dto.ID_KETUA ?? "");

  return {
    id: toSafeClientId([idKelompok, idKetua]),
    idKelompok,
    namaKelompok: String(dto.NAMA_KEL ?? ""),
    idKetua,
    idSekretaris: String(dto.ID_SEK ?? ""),
    idLO: String(dto.ID_LO ?? ""),
    idAO: String(dto.ID_AO ?? ""),
    alamat: String(dto.ALAMAT ?? ""),
    status: String(dto.STAT ?? ""),
    tanggalStatus: String(dto.TGL_STAT ?? ""),
    idPengelola: String(dto.ID_PENGELOLA ?? ""),
  };
}

export async function getKelSahList(params?: {
  page?: number;
  per_page?: number;
  search?: string;
}): Promise<KelSahListResult> {
  const sp = new URLSearchParams();
  if (params?.page) sp.set("page", String(params.page));
  if (params?.per_page) sp.set("per_page", String(params.per_page));
  if (params?.search) sp.set("search", params.search);

  const path = sp.toString() ? `${basePath}?${sp.toString()}` : basePath;

  const response = await apiFetch<PaginatedResponse<KelSahDto>>(path, {
    method: "GET",
    auth: true,
  });

  return {
    items: response.data.map(mapDtoToKelSahItem),
    meta: response.meta,
  };
}

export async function createKelSah(
  payload: KelSahCreatePayload
): Promise<KelSahItem> {
  const body = {
    ID_KEL: payload.idKelompok ?? null,
    NAMA_KEL: payload.namaKelompok ?? null,
    ID_KETUA: payload.idKetua ?? null,
    ID_SEK: payload.idSekretaris ?? null,
    ID_LO: payload.idLO ?? null,
    ID_AO: payload.idAO ?? null,
    ALAMAT: payload.alamat ?? null,
    STAT: payload.status ?? null,
    TGL_STAT: payload.tanggalStatus ?? null,
    ID_PENGELOLA: payload.idPengelola ?? null,
  };

  const raw = await apiFetch<unknown>(basePath, {
    method: "POST",
    auth: true,
    body: JSON.stringify(body),
  });

  return mapDtoToKelSahItem(unwrapApiResource<KelSahDto>(raw));
}

export async function updateKelSah(
  idKelompok: string,
  payload: KelSahUpdatePayload
): Promise<KelSahItem> {
  const body = {
    NAMA_KEL: payload.namaKelompok ?? null,
    ID_KETUA: payload.idKetua ?? null,
    ID_SEK: payload.idSekretaris ?? null,
    ID_LO: payload.idLO ?? null,
    ID_AO: payload.idAO ?? null,
    ALAMAT: payload.alamat ?? null,
    STAT: payload.status ?? null,
    TGL_STAT: payload.tanggalStatus ?? null,
    ID_PENGELOLA: payload.idPengelola ?? null,
  };

  const raw = await apiFetch<unknown>(`${basePath}/${encodeURIComponent(idKelompok)}`, {
    method: "PUT",
    auth: true,
    body: JSON.stringify(body),
  });

  return mapDtoToKelSahItem(unwrapApiResource<KelSahDto>(raw));
}

export async function deleteKelSah(idKelompok: string): Promise<void> {
  await apiFetch<void>(`${basePath}/${encodeURIComponent(idKelompok)}`, {
    method: "DELETE",
    auth: true,
  });
}

export async function exportKelSahExcel(params?: {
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

export async function exportKelSahPdf(params?: {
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

