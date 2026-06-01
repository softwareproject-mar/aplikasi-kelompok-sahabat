import { apiFetch, apiFetchBinary } from "../lib/apiClient";
import { unwrapApiResource } from "../lib/apiResource";

const basePath = "/data-penghasilan";

export interface DataPenghasilanDto {
  id?: number | string | null;
  ID?: number | string | null;
  NO_AGT: string | null;
  PENGHASILAN: string | null;
  PENGELUARAN: string | null;
  TGL_DATA: string | null;
  [key: string]: unknown;
}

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

export interface DataPenghasilanItem {
  id: string;
  noAnggota: string;
  penghasilan?: string;
  pengeluaran?: string;
  tanggalData?: string;
}

export interface DataPenghasilanListResult {
  items: DataPenghasilanItem[];
  meta?: PaginatedResponse<DataPenghasilanDto>["meta"];
}

function mapDtoToItem(dto: DataPenghasilanDto): DataPenghasilanItem {
  const noAnggota = dto.NO_AGT ?? "";
  const pk = recordPkFromDto(dto as Record<string, unknown>);
  const recordId = pk ?? (noAnggota !== "" ? noAnggota : `tmp-${Date.now()}`);

  return {
    id: recordId,
    noAnggota,
    penghasilan: dto.PENGHASILAN ?? undefined,
    pengeluaran: dto.PENGELUARAN ?? undefined,
    tanggalData: dto.TGL_DATA ?? undefined,
  };
}

export async function getDataPenghasilanList(params?: {
  page?: number;
  per_page?: number;
  NO_AGT?: string;
  search?: string;
}): Promise<DataPenghasilanListResult> {
  const sp = new URLSearchParams();
  sp.set("page", String(params?.page ?? 1));
  sp.set("per_page", String(params?.per_page ?? 20));
  if (params?.NO_AGT) sp.set("NO_AGT", params.NO_AGT);
  if (params?.search?.trim()) sp.set("search", params.search.trim());

  const path = `${basePath}?${sp.toString()}`;

  const response = await apiFetch<PaginatedResponse<DataPenghasilanDto>>(path, {
    method: "GET",
    auth: true,
  });

  return {
    items: response.data.map(mapDtoToItem),
    meta: response.meta,
  };
}

export interface CreateDataPenghasilanPayload {
  noAnggota: string;
  penghasilan?: string;
  pengeluaran?: string;
  tanggalData?: string;
}

export async function createDataPenghasilan(
  payload: CreateDataPenghasilanPayload
): Promise<DataPenghasilanItem> {
  const body: Partial<DataPenghasilanDto> = {
    NO_AGT: payload.noAnggota,
    PENGHASILAN: payload.penghasilan ?? null,
    PENGELUARAN: payload.pengeluaran ?? null,
    TGL_DATA: payload.tanggalData ?? null,
  };

  const raw = await apiFetch<unknown>(basePath, {
    method: "POST",
    auth: true,
    body: JSON.stringify(body),
  });

  return mapDtoToItem(unwrapApiResource<DataPenghasilanDto>(raw));
}

export interface UpdateDataPenghasilanPayload {
  noAnggota?: string;
  penghasilan?: string;
  pengeluaran?: string;
  tanggalData?: string;
}

export async function updateDataPenghasilan(
  recordId: string | number,
  payload: UpdateDataPenghasilanPayload
): Promise<DataPenghasilanItem> {
  const body: Partial<DataPenghasilanDto> = {
    NO_AGT: payload.noAnggota ?? null,
    PENGHASILAN: payload.penghasilan ?? null,
    PENGELUARAN: payload.pengeluaran ?? null,
    TGL_DATA: payload.tanggalData ?? null,
  };

  const raw = await apiFetch<unknown>(
    `${basePath}/${encodeURIComponent(String(recordId))}`,
    {
      method: "PUT",
      auth: true,
      body: JSON.stringify(body),
    }
  );

  return mapDtoToItem(unwrapApiResource<DataPenghasilanDto>(raw));
}

export async function deleteDataPenghasilan(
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

export async function exportDataPenghasilanExcel(params?: {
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

export async function exportDataPenghasilanPdf(params?: {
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
