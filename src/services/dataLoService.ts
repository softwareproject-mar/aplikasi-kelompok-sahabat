import { apiFetch, apiFetchBinary } from "../lib/apiClient";
import { unwrapApiResource, toSafeClientId } from "../lib/apiResource";

const basePath = "/data-lo";

export interface DataLoDto {
  ID_LO: string | null;
  NO_AGT: string | null;
  ID_TP: string | null;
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

export interface LoItem {
  id: string;
  idLO: string;
  noAnggota: string;
  idTP: string;
  nama: string;
  status?: string;
  tanggalStatus?: string;
}

export interface LoListResult {
  items: LoItem[];
  meta?: PaginatedResponse<DataLoDto>["meta"];
}

function mapDtoToLoItem(dto: DataLoDto): LoItem {
  const idLO = dto.ID_LO ?? "";
  const noAnggota = dto.NO_AGT ?? "";

  const id = toSafeClientId([idLO, noAnggota]);

  return {
    id,
    idLO,
    noAnggota,
    idTP: dto.ID_TP ?? "",
    nama: dto.NAMA ?? "",
    status: dto.STAT ?? undefined,
    tanggalStatus: dto.TGL_STAT ?? undefined,
  };
}

export async function getLoList(params?: {
  page?: number;
  per_page?: number;
  search?: string;
  ID_LO?: string;
  NO_AGT?: string;
}): Promise<LoListResult> {
  const sp = new URLSearchParams();
  if (params?.page) sp.set("page", String(params.page));
  if (params?.per_page) sp.set("per_page", String(params.per_page));
  if (params?.search) sp.set("search", params.search);
  if (params?.ID_LO) sp.set("ID_LO", params.ID_LO);
  if (params?.NO_AGT) sp.set("NO_AGT", params.NO_AGT);

  const path = sp.toString() ? `${basePath}?${sp.toString()}` : basePath;

  const response = await apiFetch<PaginatedResponse<DataLoDto>>(path, {
    method: "GET",
    auth: true,
  });

  return {
    items: response.data.map(mapDtoToLoItem),
    meta: response.meta,
  };
}

export interface LoCreatePayload {
  noAnggota?: string;
  idTP?: string;
  nama?: string;
  status?: string;
  tanggalStatus?: string;
}

export interface LoUpdatePayload extends LoCreatePayload {}

export async function createLo(payload: LoCreatePayload): Promise<LoItem> {
  const body = {
    NO_AGT: payload.noAnggota ?? null,
    ID_TP: payload.idTP ?? null,
    NAMA: payload.nama ?? null,
    STAT: payload.status ?? null,
    TGL_STAT: payload.tanggalStatus ?? null,
  };

  const dto = await apiFetch<DataLoDto>(basePath, {
    method: "POST",
    auth: true,
    body: JSON.stringify(body),
  });

  return mapDtoToLoItem(dto);
}

export async function updateLo(
  idLo: string,
  payload: LoUpdatePayload
): Promise<LoItem> {
  const body = {
    NO_AGT: payload.noAnggota ?? null,
    ID_TP: payload.idTP ?? null,
    NAMA: payload.nama ?? null,
    STAT: payload.status ?? null,
    TGL_STAT: payload.tanggalStatus ?? null,
  };

  const raw = await apiFetch<unknown>(`${basePath}/${encodeURIComponent(idLo)}`, {
    method: "PUT",
    auth: true,
    body: JSON.stringify(body),
  });

  return mapDtoToLoItem(unwrapApiResource<DataLoDto>(raw));
}

export async function deleteLo(idLo: string): Promise<void> {
  await apiFetch<void>(`${basePath}/${encodeURIComponent(idLo)}`, {
    method: "DELETE",
    auth: true,
  });
}

export async function exportLoExcel(params?: {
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

export async function exportLoPdf(params?: {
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

