import type { AnggotaDto } from "./anggotaService";
import { getAnggotaList } from "./anggotaService";
import { getMemberKelompokSnapshot } from "./memberKelompokService";

/**
 * Autocomplete nomor anggota untuk form modul data (jlh keluarga, penghasilan, kunjungan).
 * Role `user`: hanya anggota dari kelompok yang sama (sumber GET /me/kelompok → anggota_sekelompok).
 * Role lain: pencarian global lewat GET /anggota (filter admin/dll. di server).
 */
export async function fetchAnggotaOptionsForDataForms(params: {
  search: string;
  userRole?: string | null;
}): Promise<AnggotaDto[]> {
  const search = params.search.trim();
  if (search.length < 3) return [];

  const q = search.toLowerCase();

  if (params.userRole === "user") {
    try {
      const snap = await getMemberKelompokSnapshot({ page: 1, per_page: 500 });
      const list = snap?.anggota_sekelompok?.data ?? [];
      const filtered = list.filter(
        (a) =>
          String(a.NO_AGT ?? "")
            .toLowerCase()
            .includes(q) ||
          String(a.NAMA ?? "")
            .toLowerCase()
            .includes(q)
      );
      return filtered.slice(0, 50);
    } catch {
      const res = await getAnggotaList({
        page: 1,
        per_page: 50,
        search,
      });
      return res.data ?? [];
    }
  }

  const res = await getAnggotaList({
    page: 1,
    per_page: 50,
    search,
  });
  return res.data ?? [];
}
