import { apiFetch } from "../lib/apiClient";
import { unwrapApiResource } from "../lib/apiResource";
import type { AnggotaDto } from "./anggotaService";

/** Respons GET /me/kelompok (MemberKelompokSnapshotResource). */
export interface MemberKelompokSnapshotDto {
  anggota_saya?: AnggotaDto | null;
  kelompok?: Record<string, unknown>;
  anggota_sekelompok?: {
    data: AnggotaDto[];
    current_page?: number;
    last_page?: number;
    per_page?: number;
    total?: number;
  };
}

export async function getMemberKelompokSnapshot(params?: {
  page?: number;
  per_page?: number;
}): Promise<MemberKelompokSnapshotDto> {
  const sp = new URLSearchParams();
  sp.set("page", String(params?.page ?? 1));
  sp.set("per_page", String(params?.per_page ?? 500));
  const raw = await apiFetch<unknown>(`/me/kelompok?${sp.toString()}`, {
    method: "GET",
    auth: true,
  });
  return unwrapApiResource<MemberKelompokSnapshotDto>(raw);
}
