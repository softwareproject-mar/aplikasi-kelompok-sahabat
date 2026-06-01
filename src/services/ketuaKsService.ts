import { apiFetch, apiFetchBinary } from "../lib/apiClient";
import { unwrapApiResource, toSafeClientId } from "../lib/apiResource";

const basePath = "/ketua-ks";

export interface KetuaKsDto {
  ID_KET: string | null;
  NO_AGT: string | null;
  NAMA: string | null;
  STAT: string | null;
  TGL_STAT: string | null;
  NO_SK: string | null;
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

export interface KetuaKsItem {
  id: string;
  idKetua: string;
  noAnggota: string;
  nama: string;
  status?: string;
  tanggalStatus?: string;
  noSk?: string;
}

export interface KetuaKsListResult {
  items: KetuaKsItem[];
  meta?: PaginatedResponse<KetuaKsDto>["meta"];
}

function mapDtoToItem(dto: KetuaKsDto): KetuaKsItem {
  const idKetua = dto.ID_KET ?? "";
  const noAnggota = dto.NO_AGT ?? "";

  return {
    id: toSafeClientId([idKetua, noAnggota]),
    idKetua,
    noAnggota,
    nama: dto.NAMA ?? "",
    status: dto.STAT ?? undefined,
    tanggalStatus: dto.TGL_STAT ?? undefined,
    noSk: dto.NO_SK ?? undefined,
  };
}

export async function getKetuaKsList(params?: {
  page?: number;
  per_page?: number;
  ID_KET?: string;
  NO_AGT?: string;
  NAMA?: string;
  STAT?: string;
  search?: string;
}): Promise<KetuaKsListResult> {
  const sp = new URLSearchParams();
  sp.set("page", String(params?.page ?? 1));
  sp.set("per_page", String(params?.per_page ?? 20));
  if (params?.ID_KET) sp.set("ID_KET", params.ID_KET);
  if (params?.NO_AGT) sp.set("NO_AGT", params.NO_AGT);
  if (params?.NAMA) sp.set("NAMA", params.NAMA);
  if (params?.STAT) sp.set("STAT", params.STAT);
  if (params?.search) sp.set("search", params.search);

  const path = `${basePath}?${sp.toString()}`;

  const response = await apiFetch<PaginatedResponse<KetuaKsDto>>(path, {
    method: "GET",
    auth: true,
  });

  return {
    items: response.data.map(mapDtoToItem),
    meta: response.meta,
  };
}

export interface CreateKetuaKsPayload {
  noAnggota: string;
  nama?: string;
  status?: string;
  tanggalStatus?: string;
  noSk?: number;
  idKetuaOptional?: string;
}

export async function createKetuaKs(
  payload: CreateKetuaKsPayload
): Promise<KetuaKsItem> {
  const body: Partial<KetuaKsDto> = {
    // ID_KET bisa dikosongkan agar backend generate otomatis
    ID_KET: payload.idKetuaOptional ?? null,
    NO_AGT: payload.noAnggota,
    NAMA: payload.nama ?? null,
    STAT: payload.status ?? null,
    TGL_STAT: payload.tanggalStatus ?? null,
    NO_SK:
      typeof payload.noSk === "number"
        ? payload.noSk
        : payload.noSk === undefined
        ? null
        : Number(payload.noSk),
  };

  const raw = await apiFetch<unknown>(basePath, {
    method: "POST",
    auth: true,
    body: JSON.stringify(body),
  });

  return mapDtoToItem(unwrapApiResource<KetuaKsDto>(raw));
}

export interface UpdateKetuaKsPayload {
  noAnggota?: string;
  nama?: string;
  status?: string;
  tanggalStatus?: string;
  noSk?: number;
}

export async function updateKetuaKs(
  idKetua: string,
  payload: UpdateKetuaKsPayload
): Promise<KetuaKsItem> {
  const body: Partial<KetuaKsDto> = {
    NO_AGT: payload.noAnggota ?? null,
    NAMA: payload.nama ?? null,
    STAT: payload.status ?? null,
    TGL_STAT: payload.tanggalStatus ?? null,
    NO_SK:
      typeof payload.noSk === "number"
        ? payload.noSk
        : payload.noSk === undefined
        ? null
        : Number(payload.noSk),
  };

  const raw = await apiFetch<unknown>(`${basePath}/${encodeURIComponent(idKetua)}`, {
    method: "PUT",
    auth: true,
    body: JSON.stringify(body),
  });

  return mapDtoToItem(unwrapApiResource<KetuaKsDto>(raw));
}

export async function deleteKetuaKs(idKetua: string): Promise<void> {
  await apiFetch<void>(`${basePath}/${encodeURIComponent(idKetua)}`, {
    method: "DELETE",
    auth: true,
  });
}

export async function exportKetuaKsExcel(params?: {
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

export async function exportKetuaKsPdf(params?: {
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


