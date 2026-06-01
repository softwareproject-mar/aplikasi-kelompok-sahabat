import { apiFetch, apiFetchBinary } from "../lib/apiClient";
import { unwrapApiResource, toSafeClientId } from "../lib/apiResource";

const basePath = "/sekretaris-ks";

export interface SekretarisKsDto {
  ID_SEKRE: string | null;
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

export interface SekretarisKsItem {
  id: string;
  idSekretaris: string;
  noAnggota: string;
  nama: string;
  status?: string;
  tanggalStatus?: string;
  noSk?: string;
}

export interface SekretarisKsListResult {
  items: SekretarisKsItem[];
  meta?: PaginatedResponse<SekretarisKsDto>["meta"];
}

function mapDtoToItem(dto: SekretarisKsDto): SekretarisKsItem {
  const idSekretaris = dto.ID_SEKRE ?? "";
  const noAnggota = dto.NO_AGT ?? "";

  return {
    id: toSafeClientId([idSekretaris, noAnggota]),
    idSekretaris,
    noAnggota,
    nama: dto.NAMA ?? "",
    status: dto.STAT ?? undefined,
    tanggalStatus: dto.TGL_STAT ?? undefined,
    noSk: dto.NO_SK ?? undefined,
  };
}

export async function getSekretarisKsList(params?: {
  page?: number;
  per_page?: number;
  ID_SEKRE?: string;
  NO_AGT?: string;
  NAMA?: string;
  STAT?: string;
  search?: string;
}): Promise<SekretarisKsListResult> {
  const sp = new URLSearchParams();
  sp.set("page", String(params?.page ?? 1));
  sp.set("per_page", String(params?.per_page ?? 20));
  if (params?.ID_SEKRE) sp.set("ID_SEKRE", params.ID_SEKRE);
  if (params?.NO_AGT) sp.set("NO_AGT", params.NO_AGT);
  if (params?.NAMA) sp.set("NAMA", params.NAMA);
  if (params?.STAT) sp.set("STAT", params.STAT);
  if (params?.search) sp.set("search", params.search);

  const path = `${basePath}?${sp.toString()}`;

  const response = await apiFetch<PaginatedResponse<SekretarisKsDto>>(path, {
    method: "GET",
    auth: true,
  });

  return {
    items: response.data.map(mapDtoToItem),
    meta: response.meta,
  };
}

export interface CreateSekretarisKsPayload {
  noAnggota: string;
  nama?: string;
  status?: string;
  tanggalStatus?: string;
  noSk?: number;
  idSekretarisOptional?: string;
}

export async function createSekretarisKs(
  payload: CreateSekretarisKsPayload
): Promise<SekretarisKsItem> {
  const body: Partial<SekretarisKsDto> = {
    ID_SEKRE: payload.idSekretarisOptional ?? null,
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

  return mapDtoToItem(unwrapApiResource<SekretarisKsDto>(raw));
}

export interface UpdateSekretarisKsPayload {
  noAnggota?: string;
  nama?: string;
  status?: string;
  tanggalStatus?: string;
  noSk?: number;
}

export async function updateSekretarisKs(
  idSekretaris: string,
  payload: UpdateSekretarisKsPayload
): Promise<SekretarisKsItem> {
  const body: Partial<SekretarisKsDto> = {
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

  const raw = await apiFetch<unknown>(
    `${basePath}/${encodeURIComponent(idSekretaris)}`,
    {
      method: "PUT",
      auth: true,
      body: JSON.stringify(body),
    }
  );

  return mapDtoToItem(unwrapApiResource<SekretarisKsDto>(raw));
}

export async function deleteSekretarisKs(idSekretaris: string): Promise<void> {
  await apiFetch<void>(`${basePath}/${encodeURIComponent(idSekretaris)}`, {
    method: "DELETE",
    auth: true,
  });
}

export async function exportSekretarisKsExcel(params?: {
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

export async function exportSekretarisKsPdf(params?: {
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

