import { apiFetch, apiFetchBinary } from "../lib/apiClient";
import { unwrapApiResource, toSafeClientId } from "../lib/apiResource";

const basePath = "/data-pengelola";

export interface DataPengelolaDto {
  ID_PENG: string | null;
  NO_AGT: string | null;
  NO_SK: string | null;
  /** Nama anggota (dari backend join anggota). */
  NAMA?: string | null;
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

export interface DataPengelolaItem {
  id: string;
  idPengelola: string;
  noAnggota: string;
  noSk?: string;
  nama?: string;
}

export interface DataPengelolaListResult {
  items: DataPengelolaItem[];
  meta?: PaginatedResponse<DataPengelolaDto>["meta"];
}

function mapDtoToItem(dto: DataPengelolaDto): DataPengelolaItem {
  const idPengelola = dto.ID_PENG ?? "";
  const noAnggota = dto.NO_AGT ?? "";
  const nama = dto.NAMA != null && String(dto.NAMA).trim() !== "" ? String(dto.NAMA).trim() : undefined;

  return {
    id: toSafeClientId([idPengelola, noAnggota]),
    idPengelola,
    noAnggota,
    noSk: dto.NO_SK ?? undefined,
    nama,
  };
}

export async function getDataPengelolaList(params?: {
  page?: number;
  per_page?: number;
  ID_PENG?: string;
  NO_AGT?: string;
  search?: string;
}): Promise<DataPengelolaListResult> {
  const sp = new URLSearchParams();
  sp.set("page", String(params?.page ?? 1));
  sp.set("per_page", String(params?.per_page ?? 20));
  if (params?.ID_PENG) sp.set("ID_PENG", params.ID_PENG);
  if (params?.NO_AGT) sp.set("NO_AGT", params.NO_AGT);
  if (params?.search) sp.set("search", params.search);

  const path = `${basePath}?${sp.toString()}`;

  const response = await apiFetch<PaginatedResponse<DataPengelolaDto>>(path, {
    method: "GET",
    auth: true,
  });

  return {
    items: response.data.map(mapDtoToItem),
    meta: response.meta,
  };
}

export interface CreateDataPengelolaPayload {
  noAnggota: string;
  noSk?: string;
  idPengelolaOptional?: string;
}

export async function createDataPengelola(
  payload: CreateDataPengelolaPayload
): Promise<DataPengelolaItem> {
  const body: Partial<DataPengelolaDto> = {
    ID_PENG: payload.idPengelolaOptional ?? null,
    NO_AGT: payload.noAnggota,
    NO_SK: payload.noSk ?? null,
  };

  const raw = await apiFetch<unknown>(basePath, {
    method: "POST",
    auth: true,
    body: JSON.stringify(body),
  });

  return mapDtoToItem(unwrapApiResource<DataPengelolaDto>(raw));
}

export interface UpdateDataPengelolaPayload {
  noAnggota?: string;
  noSk?: string;
}

export async function updateDataPengelola(
  idPengelola: string,
  payload: UpdateDataPengelolaPayload
): Promise<DataPengelolaItem> {
  const body: Partial<DataPengelolaDto> = {
    NO_AGT: payload.noAnggota ?? null,
    NO_SK: payload.noSk ?? null,
  };

  const raw = await apiFetch<unknown>(`${basePath}/${encodeURIComponent(idPengelola)}`, {
    method: "PUT",
    auth: true,
    body: JSON.stringify(body),
  });

  return mapDtoToItem(unwrapApiResource<DataPengelolaDto>(raw));
}

export async function deleteDataPengelola(idPengelola: string): Promise<void> {
  await apiFetch<void>(`${basePath}/${encodeURIComponent(idPengelola)}`, {
    method: "DELETE",
    auth: true,
  });
}

