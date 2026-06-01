import { apiFetch, apiFetchBinary } from "../lib/apiClient";
import { unwrapApiResource, toSafeClientId } from "../lib/apiResource";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL as string | undefined;

/** Subpath deploy Laravel di server production (bukan dari env). */
export const KUNJUNGAN_PUBLIC_BASE_PATH = "/obormas";

export interface DataKunjunganDto {
  NO_URT: number | string | null;
  ID_LO: string | null;
  NO_AGT: string | null;
  ID_KEL_SAH: string | null;
  nama_kelompok?: string | null;
  nama_anggota?: string | null;
  TGL_KUN: string | null;
  KEGIATAN: string | null;
  ID_PIC: string | null;
  JLH_PESERTA: number | string | null;
  foto_path?: string | null;
  foto_url?: string | null;
  foto_api_url?: string | null;
  latitude?: number | string | null;
  longitude?: number | string | null;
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

export interface KunjunganItem {
  id: string;
  noUrt: number;
  idLO: string;
  noAnggota: string;
  idKelompok: string;
  namaKelompok?: string;
  namaAnggota?: string;
  tanggal: string;
  kegiatan: string;
  idPIC: string;
  peserta: number;
  foto?: string;
  latitude?: number;
  longitude?: number;
}

export interface KunjunganListResult {
  items: KunjunganItem[];
  meta?: PaginatedResponse<DataKunjunganDto>["meta"];
}

function getApiOrigin(): string | undefined {
  if (!API_BASE_URL) return undefined;
  try {
    return new URL(API_BASE_URL).origin;
  } catch {
    return undefined;
  }
}

/** Base path untuk URL publik (foto); pakem kunjungan = subpath deploy backend. */
function getKunjunganAppBasePath(): string {
  const pakem = KUNJUNGAN_PUBLIC_BASE_PATH.trim().replace(/^\/+|\/+$/g, "");
  return pakem ? `/${pakem}` : "";
}

/**
 * Backend sering mengembalikan http(s)://host/storage/... padahal file di
 * http(s)://host/obormas/storage/... — tanpa cek hostname supaya tidak gagal
 * bila env API dan host di foto_url beda (contoh build emulator vs server).
 */
function injectKunjunganPublicBaseIfRootStorage(url: string): string {
  const basePath = getKunjunganAppBasePath();
  if (!basePath || !url.trim()) return url;
  try {
    const parsed = new URL(url);
    const path = parsed.pathname;
    if (!path.startsWith("/storage/")) {
      return url;
    }
    const baseNorm = basePath.replace(/\/+$/, "");
    if (path === `${baseNorm}/storage` || path.startsWith(`${baseNorm}/storage/`)) {
      return url;
    }
    return `${parsed.origin}${basePath}${path}${parsed.search}`;
  } catch {
    return url;
  }
}

function resolveFotoUrl(dto: DataKunjunganDto): string | undefined {
  const apiOrigin = getApiOrigin();
  const apiAppBasePath = getKunjunganAppBasePath();
  const fromUrl = dto.foto_url?.trim();
  const fromPath = dto.foto_path?.trim();

  /*
   * URL tampilan harus ke file publik Laravel:
   *   {origin}/obormas/storage/data_kunjungan/xxx.jpg
   * Utamakan foto_path (path relatif di disk public) — konsisten dengan link file nyata.
   * Jangan pakai foto_api_url (/api/.../photo): route itu pakai Sanctum; <img src> tidak kirim Bearer.
   */
  if (fromPath && apiOrigin) {
    const normalizedPath = fromPath.replace(/^\/+/, "");
    return `${apiOrigin}${apiAppBasePath}/storage/${normalizedPath}`;
  }

  if (fromUrl) {
    try {
      const parsed = new URL(fromUrl);
      if (
        apiOrigin &&
        (parsed.hostname === "127.0.0.1" || parsed.hostname === "localhost")
      ) {
        const normalizedPath = parsed.pathname.startsWith("/storage/")
          ? `${apiAppBasePath}${parsed.pathname}`
          : parsed.pathname;
        return `${apiOrigin}${normalizedPath}${parsed.search}`;
      }
      const withBase = injectKunjunganPublicBaseIfRootStorage(fromUrl);
      if (withBase !== fromUrl) {
        return withBase;
      }
      if (apiOrigin && parsed.origin === apiOrigin) {
        if (parsed.pathname.startsWith("/storage/") && apiAppBasePath) {
          return `${apiOrigin}${apiAppBasePath}${parsed.pathname}${parsed.search}`;
        }
      }
      return fromUrl;
    } catch {
      if (apiOrigin) {
        if (fromUrl.startsWith("/storage/") && apiAppBasePath) {
          return `${apiOrigin}${apiAppBasePath}${fromUrl}`;
        }
        return fromUrl.startsWith("/")
          ? `${apiOrigin}${fromUrl}`
          : `${apiOrigin}${apiAppBasePath}/${fromUrl}`;
      }
      return fromUrl;
    }
  }

  return undefined;
}

function mapDtoToItem(dto: DataKunjunganDto): KunjunganItem {
  const toCoordinate = (value: number | string | null | undefined): number | undefined => {
    if (value === null || value === undefined || value === "") return undefined;
    const parsed = typeof value === "number" ? value : Number(String(value).trim());
    return Number.isFinite(parsed) ? parsed : undefined;
  };

  const noUrt = Number(dto.NO_URT ?? 0);
  const idLO = dto.ID_LO ?? "";
  const noAnggota = dto.NO_AGT ?? "";

  return {
    id: toSafeClientId([String(noUrt), idLO, noAnggota]),
    noUrt,
    idLO,
    noAnggota,
    idKelompok: dto.ID_KEL_SAH ?? "",
    namaKelompok: dto.nama_kelompok?.trim() || undefined,
    namaAnggota: dto.nama_anggota?.trim() || undefined,
    tanggal: dto.TGL_KUN ?? "",
    kegiatan: dto.KEGIATAN ?? "",
    idPIC: dto.ID_PIC ?? "",
    peserta: Number(dto.JLH_PESERTA ?? 0),
    foto: resolveFotoUrl(dto),
    latitude: toCoordinate(dto.latitude),
    longitude: toCoordinate(dto.longitude),
  };
}

export interface CreateKunjunganPayload {
  ID_LO?: string;
  NO_AGT?: string;
  ID_KEL_SAH?: string;
  TGL_KUN?: string;
  KEGIATAN?: string;
  ID_PIC?: string;
  JLH_PESERTA?: number;
  photo?: File | null;
  latitude?: number | null;
  longitude?: number | null;
}

export async function getKunjunganList(params?: {
  page?: number;
  per_page?: number;
  ID_LO?: string;
  NO_AGT?: string;
  ID_KEL_SAH?: string;
  TGL_KUN?: string;
  KEGIATAN?: string;
  ID_PIC?: string;
  /** Nama kelompok atau nama anggota (substring) */
  search?: string;
}): Promise<KunjunganListResult> {
  const sp = new URLSearchParams();
  sp.set("page", String(params?.page ?? 1));
  sp.set("per_page", String(params?.per_page ?? 10000));
  if (params?.ID_LO) sp.set("ID_LO", params.ID_LO);
  if (params?.NO_AGT) sp.set("NO_AGT", params.NO_AGT);
  if (params?.ID_KEL_SAH) sp.set("ID_KEL_SAH", params.ID_KEL_SAH);
  if (params?.TGL_KUN) sp.set("TGL_KUN", params.TGL_KUN);
  if (params?.KEGIATAN) sp.set("KEGIATAN", params.KEGIATAN);
  if (params?.ID_PIC) sp.set("ID_PIC", params.ID_PIC);
  if (params?.search?.trim()) sp.set("search", params.search.trim());

  const response = await apiFetch<PaginatedResponse<DataKunjunganDto>>(
    `/data-kunjungan?${sp.toString()}`,
    {
      method: "GET",
      auth: true,
    }
  );

  return {
    items: response.data.map(mapDtoToItem),
    meta: response.meta,
  };
}

export async function createKunjungan(
  payload: CreateKunjunganPayload
): Promise<KunjunganItem> {
  const formData = new FormData();

  Object.entries(payload).forEach(([key, value]) => {
    if (value === undefined || value === null) return;
    if (key === "photo" && value instanceof File) {
      formData.append("photo", value);
    } else {
      formData.append(key, String(value));
    }
  });

  const raw = await apiFetch<unknown>("/data-kunjungan", {
    method: "POST",
    auth: true,
    body: formData,
  });

  return mapDtoToItem(unwrapApiResource<DataKunjunganDto>(raw));
}

export interface UpdateKunjunganPayload extends CreateKunjunganPayload {}

export async function updateKunjungan(
  recordId: number | string,
  payload: UpdateKunjunganPayload
): Promise<KunjunganItem> {
  const formData = new FormData();

  Object.entries(payload).forEach(([key, value]) => {
    if (value === undefined || value === null) return;
    if (key === "photo" && value instanceof File) {
      formData.append("photo", value);
    } else {
      formData.append(key, String(value));
    }
  });

  const raw = await apiFetch<unknown>(
    `/data-kunjungan/${encodeURIComponent(String(recordId))}`,
    {
      method: "PUT",
      auth: true,
      body: formData,
    }
  );

  return mapDtoToItem(unwrapApiResource<DataKunjunganDto>(raw));
}

export async function deleteKunjungan(recordId: number | string): Promise<void> {
  await apiFetch<void>(`/data-kunjungan/${encodeURIComponent(String(recordId))}`, {
    method: "DELETE",
    auth: true,
  });
}

export async function exportKunjunganExcel(params?: {
  search?: string;
  limit?: number;
}): Promise<{ blob: Blob; filename: string }> {
  const sp = new URLSearchParams();
  if (params?.search) sp.set("search", params.search);
  if (params?.limit != null) sp.set("limit", String(params.limit));
  const q = sp.toString();
  const path = `/data-kunjungan/export/excel${q ? `?${q}` : ""}`;
  return apiFetchBinary(path.replace(/^\/+/, ""), { method: "GET", auth: true });
}

export async function exportKunjunganPdf(params?: {
  search?: string;
  limit?: number;
}): Promise<{ blob: Blob; filename: string }> {
  const sp = new URLSearchParams();
  if (params?.search) sp.set("search", params.search);
  if (params?.limit != null) sp.set("limit", String(params.limit));
  const q = sp.toString();
  const path = `/data-kunjungan/export/pdf${q ? `?${q}` : ""}`;
  return apiFetchBinary(path.replace(/^\/+/, ""), { method: "GET", auth: true });
}

export interface AdminKunjunganGroupRow {
  id_kel_sah: string;
  nama_kelompok: string;
  frekuensi: number;
}

export interface AdminKunjunganAnggotaRow {
  no_agt: string;
  nama_anggota: string;
  frekuensi: number;
  tanggal_terakhir: string | null;
}

/** Filter opsional laporan admin (query ke endpoint report & list kunjungan). */
export interface AdminKunjunganReportFilters {
  search?: string;
}

function appendAdminReportQuery(sp: URLSearchParams, filters?: AdminKunjunganReportFilters): void {
  if (!filters) return;
  if (filters.search?.trim()) sp.set("search", filters.search.trim());
}

export async function getAdminReportGroupSummary(
  filters?: AdminKunjunganReportFilters
): Promise<AdminKunjunganGroupRow[]> {
  const sp = new URLSearchParams();
  appendAdminReportQuery(sp, filters);
  const q = sp.toString();
  const path = `/admin/data-kunjungan/report/group-summary${q ? `?${q}` : ""}`;
  const res = await apiFetch<{ data: AdminKunjunganGroupRow[] }>(path, { method: "GET", auth: true });
  return Array.isArray(res.data) ? res.data : [];
}

export async function getAdminReportAnggotaSummary(
  idKelSah: string,
  filters?: AdminKunjunganReportFilters
): Promise<AdminKunjunganAnggotaRow[]> {
  const id = encodeURIComponent(idKelSah.trim());
  const sp = new URLSearchParams();
  appendAdminReportQuery(sp, filters);
  const q = sp.toString();
  const path = `/admin/data-kunjungan/report/by-kelompok/${id}/anggota-summary${q ? `?${q}` : ""}`;
  const res = await apiFetch<{ data: AdminKunjunganAnggotaRow[] }>(path, { method: "GET", auth: true });
  return Array.isArray(res.data) ? res.data : [];
}

