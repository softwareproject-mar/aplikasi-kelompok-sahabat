import { apiFetch, apiFetchBinary } from "../lib/apiClient";
import { unwrapApiResource, toSafeClientId } from "../lib/apiResource";

const basePath = "/data-ao";

export interface DataAoDto {
  ID_AO: string | null;
  NO_AGT: string | null;
  NAMA: string | null;
  STAT: string | null;
  TGL_STAT: string | null;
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

export interface AoItem {
  id: string;
  idAO: string;
  noAnggota: string;
  nama: string;
  status?: string;
  tanggalStatus?: string;
}

export interface AoListResult {
  items: AoItem[];
  meta?: PaginatedResponse<DataAoDto>["meta"];
}

function mapDtoToAoItem(dto: DataAoDto): AoItem {
  const idAO = dto.ID_AO ?? "";
  const noAnggota = dto.NO_AGT ?? "";

  const id = toSafeClientId([idAO, noAnggota]);

  return {
    id,
    idAO,
    noAnggota,
    nama: dto.NAMA ?? "",
    status: dto.STAT ?? undefined,
    tanggalStatus: dto.TGL_STAT ?? undefined,
  };
}

export async function getAoList(params?: {
  page?: number;
  per_page?: number;
  search?: string;
  ID_AO?: string;
  NO_AGT?: string;
}): Promise<AoListResult> {
  const sp = new URLSearchParams();
  if (params?.page) sp.set("page", String(params.page));
  if (params?.per_page) sp.set("per_page", String(params.per_page));
  if (params?.search) sp.set("search", params.search);
  if (params?.ID_AO) sp.set("ID_AO", params.ID_AO);
  if (params?.NO_AGT) sp.set("NO_AGT", params.NO_AGT);

  const path = sp.toString() ? `${basePath}?${sp.toString()}` : basePath;

  const response = await apiFetch<PaginatedResponse<DataAoDto>>(path, {
    method: "GET",
    auth: true,
  });

  return {
    items: response.data.map(mapDtoToAoItem),
    meta: response.meta,
  };
}

export interface AoCreatePayload {
  noAnggota?: string;
  nama?: string;
  status?: string;
  tanggalStatus?: string;
}

export interface AoUpdatePayload extends AoCreatePayload {}

export async function createAo(payload: AoCreatePayload): Promise<AoItem> {
  const body = {
    NO_AGT: payload.noAnggota ?? null,
    NAMA: payload.nama ?? null,
    STAT: payload.status ?? null,
    TGL_STAT: payload.tanggalStatus ?? null,
  };

  const raw = await apiFetch<unknown>(basePath, {
    method: "POST",
    auth: true,
    body: JSON.stringify(body),
  });

  return mapDtoToAoItem(unwrapApiResource<DataAoDto>(raw));
}

export async function updateAo(
  idAo: string,
  payload: AoUpdatePayload
): Promise<AoItem> {
  const body = {
    NO_AGT: payload.noAnggota ?? null,
    NAMA: payload.nama ?? null,
    STAT: payload.status ?? null,
    TGL_STAT: payload.tanggalStatus ?? null,
  };

  const raw = await apiFetch<unknown>(`${basePath}/${encodeURIComponent(idAo)}`, {
    method: "PUT",
    auth: true,
    body: JSON.stringify(body),
  });

  return mapDtoToAoItem(unwrapApiResource<DataAoDto>(raw));
}

export async function deleteAo(idAo: string): Promise<void> {
  await apiFetch<void>(`${basePath}/${encodeURIComponent(idAo)}`, {
    method: "DELETE",
    auth: true,
  });
}

export async function exportAoExcel(params?: {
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

export async function exportAoPdf(params?: {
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

