import { useEffect, useState } from "react";
import { ArrowLeft, Search } from "lucide-react";
import { ItemsPerPageDropdown } from "./ui/ItemsPerPageDropdown";
import { getAnggotaList, AnggotaDto } from "../../services/anggotaService";
import { useDebouncedValue } from "../../hooks/useDebouncedValue";

interface MemberRow {
  id: string;
  noAnggota: string;
  nama: string;
  idKetua: string;
  idKSAsal?: string;
  tanggalMTS?: string;
  tahunAktif?: string;
  tanggalJA?: string;
}

interface MemberKelompokReadOnlyScreenProps {
  onBack: () => void;
}

function mapDtoToRow(row: AnggotaDto): MemberRow {
  return {
    id: String(row.NO_AGT),
    noAnggota: String(row.NO_AGT),
    nama: String(row.NAMA ?? ""),
    idKetua: String(row.ID_KS ?? ""),
    idKSAsal: String(row.ID_KS_ASL ?? ""),
    tanggalMTS: String(row.TGL_MTS ?? ""),
    tahunAktif: String(row.TGL_AKTIF ?? ""),
    tanggalJA: String(row.TGL_JA ?? ""),
  };
}

export function MemberKelompokReadOnlyScreen({ onBack }: MemberKelompokReadOnlyScreenProps) {
  const [members, setMembers] = useState<MemberRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(20);
  const [lastPage, setLastPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState("");
  const debouncedSearch = useDebouncedValue(searchQuery);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        setLoading(true);
        setError(null);
        const res = await getAnggotaList({
          page: currentPage,
          per_page: itemsPerPage,
          search: debouncedSearch.trim() || undefined,
        });
        if (cancelled) return;

        setLastPage(res.meta?.last_page ?? 1);

        const mapped: MemberRow[] = (res.data || []).map((row) => mapDtoToRow(row as AnggotaDto));
        setMembers(mapped);
      } catch (e: unknown) {
        if (!cancelled) {
          const body = e as { body?: { message?: string } };
          setError(body?.body?.message || "Gagal memuat data anggota. Silakan coba lagi.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, [currentPage, itemsPerPage, debouncedSearch]);

  return (
    <div className="flex-1 bg-gradient-to-b from-gray-50 to-white relative overflow-y-auto">
      <div className="app-brand-screen-header shadow-md">
        <div
          className="absolute top-0 right-0 w-32 h-32 rounded-full opacity-20 -translate-y-16 translate-x-16"
          style={{ backgroundColor: "var(--brand-orange-300)" }}
        />
        <div
          className="absolute bottom-0 left-0 w-24 h-24 rounded-full opacity-10 translate-y-12 -translate-x-12"
          style={{ backgroundColor: "var(--brand-orange-600)" }}
        />

        <div className="px-4 relative z-10 w-full">
          <div className="flex items-center justify-center h-14">
            <button
              type="button"
              onClick={onBack}
              className="absolute left-4 w-10 h-10 flex items-center justify-center transition-colors active:scale-95"
            >
              <ArrowLeft size={24} className="text-[#1e4070]" strokeWidth={2.5} />
            </button>
            <h1 className="text-2xl font-bold text-[#1e4070] text-center">Anggota Kelompok</h1>
          </div>
        </div>
      </div>


      <div className="px-4 pb-4 pt-2">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
          <input
            type="text"
            placeholder="Cari data anggota"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full pl-10 pr-4 py-2.5 bg-white rounded-xl border border-gray-200 text-sm text-gray-700 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500 shadow-sm"
          />
        </div>
      </div>

      <div className="px-4 pb-6">
        <div className="bg-white rounded-2xl shadow-md border border-gray-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gradient-to-r from-amber-50 to-amber-100 border-b border-amber-200">
                <tr>
                  <th className="px-3 py-2 text-left text-xs font-bold text-[#1e4070]">No</th>
                  <th className="px-3 py-2 text-left text-xs font-bold text-[#1e4070]">Nomor Anggota</th>
                  <th className="px-3 py-2 text-left text-xs font-bold text-[#1e4070]">Nama</th>
                  <th className="px-3 py-2 text-left text-xs font-bold text-[#1e4070]">ID Kelompok</th>
                  <th className="px-3 py-2 text-left text-xs font-bold text-[#1e4070]">ID KS Asal</th>
                  <th className="px-3 py-2 text-left text-xs font-bold text-[#1e4070]">Tanggal MTS</th>
                  <th className="px-3 py-2 text-left text-xs font-bold text-[#1e4070]">Tahun Aktif</th>
                  <th className="px-3 py-2 text-left text-xs font-bold text-[#1e4070]">Tanggal JA</th>
                </tr>
              </thead>
              <tbody>
                {members.map((member, index) => (
                  <tr key={member.id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="px-3 py-3 text-xs text-gray-700">
                      {(currentPage - 1) * itemsPerPage + index + 1}
                    </td>
                    <td className="px-3 py-3 text-xs text-gray-700">{member.noAnggota}</td>
                    <td className="px-3 py-3 text-xs text-gray-700 font-medium">{member.nama}</td>
                    <td className="px-3 py-3 text-xs text-gray-700">{member.idKetua}</td>
                    <td className="px-3 py-3 text-xs text-gray-700">{member.idKSAsal || "-"}</td>
                    <td className="px-3 py-3 text-xs text-gray-700">{member.tanggalMTS || "-"}</td>
                    <td className="px-3 py-3 text-xs text-gray-700">{member.tahunAktif || "-"}</td>
                    <td className="px-3 py-3 text-xs text-gray-700">{member.tanggalJA || "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {members.length === 0 && (
            <div className="py-12 text-center">
              <p className="text-sm text-gray-500">
                {loading ? "Memuat data anggota..." : error || "Tidak ada data anggota ditemukan"}
              </p>
            </div>
          )}
        </div>

        {lastPage > 1 && (
          <div className="mt-4 flex flex-col items-center gap-2.5">
            <div className="flex items-center gap-1.5">
              <ItemsPerPageDropdown
                id="member-kelompok-ro-page-size"
                value={itemsPerPage}
                onChange={(n) => {
                  setItemsPerPage(n);
                  setCurrentPage(1);
                }}
              />
              <span className="text-[11px] text-[#999]">/ halaman</span>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1 || loading}
                className={`w-7 h-7 rounded-md flex items-center justify-center transition-all ${
                  currentPage === 1 || loading
                    ? "bg-[#f5f5f5] text-[#ccc] cursor-not-allowed"
                    : "bg-[#1e4d7b] text-white hover:bg-[#163a5f] active:scale-95"
                }`}
              >
                <span className="text-xs">{"<"}</span>
              </button>
              <div className="text-[14px] font-medium">
                <span className="text-[var(--brand-orange-500)]">{currentPage}</span>
                <span className="text-[#ccc] mx-1">/</span>
                <span className="text-[#1e4d7b]">{lastPage}</span>
              </div>
              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.min(lastPage, p + 1))}
                disabled={currentPage === lastPage || loading}
                className={`w-7 h-7 rounded-md flex items-center justify-center transition-all ${
                  currentPage === lastPage || loading
                    ? "bg-[#f5f5f5] text-[#ccc] cursor-not-allowed"
                    : "bg-[#1e4d7b] text-white hover:bg-[#163a5f] active:scale-95"
                }`}
              >
                <span className="text-xs">{">"}</span>
              </button>
            </div>
          </div>
        )}
      </div>

    </div>
  );
}
