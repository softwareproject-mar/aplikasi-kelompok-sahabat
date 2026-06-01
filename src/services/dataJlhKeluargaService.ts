import { apiFetch, apiFetchBinary } from "../lib/apiClient";
import { unwrapApiResource } from "../lib/apiResource";

const basePath = "/data-jlh-keluarga";

export interface DataJlhKeluargaDto {
  id?: number | string | null;
  /** Primary key dari Firebird / serialisasi API (huruf besar). */
  ID?: number | string | null;
  NO_AGT: string | null;
  JLH_AGT_KEL?: number | null;
  JLH_KEL?: number | null;
  TGL?: string | null;
  [key: string]: unknown;
}

/** Primary key record; hindari fallback ke NO_AGT untuk route DELETE/PUT yang pakai ID numerik. */
function recordPkFromDto(dto: Record<string, unknown>): string | undefined {
  for (const key of ["id", "ID", "Id"]) {
    const v = dto[key];
    if (v !== undefined && v !== null && String(v).trim() !== "") {
      return String(v).trim();
    }
  }
  return undefined;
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

export interface JlhKeluargaItem {
  id: string;
  noAnggota: string;
  jumlahKeluarga: number;
  tanggal?: string;
}

export interface JlhKeluargaListResult {
  items: JlhKeluargaItem[];
  meta?: PaginatedResponse<DataJlhKeluargaDto>["meta"];
}

function mapDtoToItem(dto: DataJlhKeluargaDto): JlhKeluargaItem {
  const noAnggota = dto.NO_AGT ?? "";
  const pk = recordPkFromDto(dto as Record<string, unknown>);
  const recordId = pk ?? (noAnggota !== "" ? noAnggota : `tmp-${Date.now()}`);

  return {
    id: recordId,
    noAnggota,
    jumlahKeluarga: Number(
      (dto.JLH_AGT_KEL ?? dto.JLH_KEL ?? 0) as number
    ),
    tanggal: dto.TGL ?? undefined,
  };
}

export async function getJlhKeluargaList(params?: {
  page?: number;
  per_page?: number;
  NO_AGT?: string;
  search?: string;
}): Promise<JlhKeluargaListResult> {
  const sp = new URLSearchParams();
  sp.set("page", String(params?.page ?? 1));
  sp.set("per_page", String(params?.per_page ?? 20));
  if (params?.NO_AGT) sp.set("NO_AGT", params.NO_AGT);
  if (params?.search?.trim()) sp.set("search", params.search.trim());

  const path = `${basePath}?${sp.toString()}`;

  const response = await apiFetch<PaginatedResponse<DataJlhKeluargaDto>>(path, {
    method: "GET",
    auth: true,
  });

  return {
    items: response.data.map(mapDtoToItem),
    meta: response.meta,
  };
}

export interface CreateJlhKeluargaPayload {
  noAnggota: string;
  jumlahKeluarga?: number;
  tanggal?: string;
}

export async function createJlhKeluarga(
  payload: CreateJlhKeluargaPayload
): Promise<JlhKeluargaItem> {
  const body = {
    NO_AGT: payload.noAnggota,
    JLH_AGT_KEL:
      typeof payload.jumlahKeluarga === "number"
        ? payload.jumlahKeluarga
        : null,
    TGL: payload.tanggal ?? null,
  };

  const raw = await apiFetch<unknown>(basePath, {
    method: "POST",
    auth: true,
    body: JSON.stringify(body),
  });

  return mapDtoToItem(unwrapApiResource<DataJlhKeluargaDto>(raw));
}

export interface UpdateJlhKeluargaPayload {
  noAnggota?: string;
  jumlahKeluarga?: number;
  tanggal?: string;
}

export async function updateJlhKeluarga(
  recordId: string | number,
  payload: UpdateJlhKeluargaPayload
): Promise<JlhKeluargaItem> {
  const body = {
    NO_AGT: payload.noAnggota ?? null,
    JLH_AGT_KEL:
      typeof payload.jumlahKeluarga === "number" ? payload.jumlahKeluarga : null,
    TGL: payload.tanggal ?? null,
  };

  const raw = await apiFetch<unknown>(
    `${basePath}/${encodeURIComponent(String(recordId))}`,
    {
      method: "PUT",
      auth: true,
      body: JSON.stringify(body),
    }
  );

  return mapDtoToItem(unwrapApiResource<DataJlhKeluargaDto>(raw));
}

export async function deleteJlhKeluarga(
  recordId: string | number
): Promise<void> {
  await apiFetch<void>(
    `${basePath}/${encodeURIComponent(String(recordId))}`,
    {
      method: "DELETE",
      auth: true,
    }
  );
}

export async function exportJlhKeluargaExcel(params?: {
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

export async function exportJlhKeluargaPdf(params?: {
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
