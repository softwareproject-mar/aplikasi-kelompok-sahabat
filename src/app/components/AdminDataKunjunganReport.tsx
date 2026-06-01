import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, ChevronLeft, ChevronRight, FileText, Search, Table } from "lucide-react";
import {
  exportKunjunganExcel,
  exportKunjunganPdf,
  getAdminReportAnggotaSummary,
  getAdminReportGroupSummary,
  getKunjunganList,
  KUNJUNGAN_PUBLIC_BASE_PATH,
  type AdminKunjunganAnggotaRow,
  type AdminKunjunganGroupRow,
  type AdminKunjunganReportFilters,
  type KunjunganItem,
} from "../../services/dataKunjunganService";
import { formatApiErrorMessage } from "../../lib/apiResource";
import { saveBackendExportBlob } from "../../services/exportService";
import { toast } from "sonner";
import { ItemsPerPageDropdown } from "./ui/ItemsPerPageDropdown";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL as string | undefined;

const FILTER_INPUT_CLASS =
  "w-full min-w-0 h-9 pl-10 pr-3 bg-white rounded-xl border border-gray-200 text-sm text-gray-700 placeholder:text-gray-400 shadow-sm focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500";

const EXPORT_BTN_CLASS =
  "w-9 h-9 flex items-center justify-center rounded-xl transition-all active:scale-95 disabled:opacity-60 disabled:cursor-not-allowed";

function buildGoogleMapsUrl(latitude: number, longitude: number): string {
  return `https://www.google.com/maps?q=${latitude},${longitude}`;
}

function buildPreviewCandidates(imageUrl: string): string[] {
  const out: string[] = [];
  const pushUnique = (value: string | null | undefined) => {
    if (!value) return;
    const v = value.trim();
    if (!v) return;
    if (!out.includes(v)) out.push(v);
  };

  pushUnique(imageUrl);

  const appBasePath = KUNJUNGAN_PUBLIC_BASE_PATH.trim().replace(/^\/+|\/+$/g, "");
  const basePrefix = appBasePath ? `/${appBasePath}` : "";

  try {
    const parsed = new URL(imageUrl);
    if (parsed.pathname.startsWith("/storage/") && basePrefix) {
      pushUnique(`${parsed.origin}${basePrefix}${parsed.pathname}${parsed.search}`);
    }
    if (API_BASE_URL) {
      const apiOrigin = new URL(API_BASE_URL).origin;
      if (parsed.pathname.startsWith("/storage/") && basePrefix) {
        pushUnique(`${apiOrigin}${basePrefix}${parsed.pathname}${parsed.search}`);
      }
      pushUnique(`${apiOrigin}${parsed.pathname}${parsed.search}`);
    }
  } catch {
    // ignore
  }

  return out;
}

type ReportLevel = "A" | "B" | "C";

export function AdminDataKunjunganReport() {
  const [level, setLevel] = useState<ReportLevel>("A");
  const [groups, setGroups] = useState<AdminKunjunganGroupRow[]>([]);
  const [anggotaRows, setAnggotaRows] = useState<AdminKunjunganAnggotaRow[]>([]);
  const [detailRows, setDetailRows] = useState<KunjunganItem[]>([]);

  const [selectedIdKel, setSelectedIdKel] = useState("");
  const [selectedNamaKel, setSelectedNamaKel] = useState("");
  const [selectedNoAgt, setSelectedNoAgt] = useState("");
  const [selectedNamaAgt, setSelectedNamaAgt] = useState("");

  const [loading, setLoading] = useState(false);
  const [listError, setListError] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  const [showImagePreview, setShowImagePreview] = useState(false);
  const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null);
  const [previewCandidates, setPreviewCandidates] = useState<string[]>([]);
  const [previewCandidateIndex, setPreviewCandidateIndex] = useState(0);
  const [previewLoadError, setPreviewLoadError] = useState<string | null>(null);

  /** Pagination per tingkat — gaya sama dengan RiwayatAktivitasContent */
  const [itemsPerPage, setItemsPerPage] = useState(5);
  const [pageA, setPageA] = useState(1);
  const [pageB, setPageB] = useState(1);
  const [pageC, setPageC] = useState(1);

  /** Kata kunci pencarian yang dikirim ke API (diperbarui dengan Enter di search bar). */
  const [appliedSearch, setAppliedSearch] = useState("");
  const [draftSearch, setDraftSearch] = useState("");

  useEffect(() => {
    if (level !== "A") {
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        setListError(null);
        const q = appliedSearch.trim();
        const filters: AdminKunjunganReportFilters | undefined = q ? { search: q } : undefined;
        const rows = await getAdminReportGroupSummary(filters);
        if (!cancelled) {
          setGroups(rows);
        }
      } catch (e) {
        if (!cancelled) {
          setListError(formatApiErrorMessage(e));
          setGroups([]);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [level, appliedSearch]);

  useEffect(() => {
    if (level !== "B" || !selectedIdKel.trim()) {
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        setListError(null);
        const q = appliedSearch.trim();
        const filters: AdminKunjunganReportFilters | undefined = q ? { search: q } : undefined;
        const rows = await getAdminReportAnggotaSummary(selectedIdKel, filters);
        if (!cancelled) {
          setAnggotaRows(rows);
        }
      } catch (e) {
        if (!cancelled) {
          setListError(formatApiErrorMessage(e));
          setAnggotaRows([]);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [level, selectedIdKel, appliedSearch]);

  useEffect(() => {
    if (level !== "C" || !selectedIdKel.trim() || !selectedNoAgt.trim()) {
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        setListError(null);
        const q = appliedSearch.trim();
        const res = await getKunjunganList({
          page: 1,
          per_page: 5000,
          ID_KEL_SAH: selectedIdKel,
          NO_AGT: selectedNoAgt,
          ...(q ? { search: q } : {}),
        });
        if (!cancelled) {
          setDetailRows(res.items);
        }
      } catch (e) {
        if (!cancelled) {
          setListError(formatApiErrorMessage(e));
          setDetailRows([]);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [level, selectedIdKel, selectedNoAgt, appliedSearch]);

  const applySearchFromInput = useCallback(() => {
    setAppliedSearch(draftSearch.trim());
    setPageA(1);
    setPageB(1);
    setPageC(1);
  }, [draftSearch]);

  const openGroupDetail = (row: AdminKunjunganGroupRow) => {
    setSelectedIdKel(row.id_kel_sah);
    setSelectedNamaKel(row.nama_kelompok || row.id_kel_sah);
    setLevel("B");
    setPageB(1);
    setListError(null);
  };

  const openAnggotaDetail = (row: AdminKunjunganAnggotaRow, idKelSah: string) => {
    setSelectedIdKel(idKelSah);
    setSelectedNoAgt(row.no_agt);
    setSelectedNamaAgt(row.nama_anggota || row.no_agt);
    setLevel("C");
    setListError(null);
    setPageC(1);
  };

  const handleExportPDF = async () => {
    setIsExporting(true);
    try {
      const { blob, filename } = await exportKunjunganPdf({});
      await saveBackendExportBlob(blob, filename, "application/pdf");
    } catch (error: unknown) {
      const err = error as { message?: string };
      toast.error(err?.message || "Gagal export PDF Data Kunjungan.");
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportExcel = async () => {
    setIsExporting(true);
    try {
      const { blob, filename } = await exportKunjunganExcel({});
      await saveBackendExportBlob(
        blob,
        filename,
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
      );
    } catch (error: unknown) {
      const err = error as { message?: string };
      toast.error(err?.message || "Gagal export Excel Data Kunjungan.");
    } finally {
      setIsExporting(false);
    }
  };

  const openImagePreview = (imageUrl?: string) => {
    const safeInputUrl = (imageUrl ?? "").trim();
    const candidates = buildPreviewCandidates(safeInputUrl);
    setPreviewCandidates(candidates);
    setPreviewCandidateIndex(0);
    setPreviewLoadError(null);
    setPreviewImageUrl(candidates[0] ?? safeInputUrl ?? null);
    setShowImagePreview(true);
    if (!safeInputUrl) {
      setPreviewLoadError("URL gambar kosong/tidak valid.");
    }
  };

  const closeImagePreview = () => {
    setShowImagePreview(false);
    setPreviewImageUrl(null);
    setPreviewCandidates([]);
    setPreviewCandidateIndex(0);
    setPreviewLoadError(null);
  };

  const goBack = () => {
    if (level === "C") {
      setLevel("B");
      setDetailRows([]);
      setSelectedNoAgt("");
      setSelectedNamaAgt("");
      return;
    }
    if (level === "B") {
      setLevel("A");
      setAnggotaRows([]);
      setSelectedIdKel("");
      setSelectedNamaKel("");
    }
  };

  const handleItemsPerPageChange = (n: number) => {
    setItemsPerPage(n);
    setPageA(1);
    setPageB(1);
    setPageC(1);
  };

  const handleReportPageChange = (setter: (p: number) => void, page: number) => {
    setter(page);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const totalPagesA = Math.max(1, Math.ceil(groups.length / itemsPerPage));
  const totalPagesB = Math.max(1, Math.ceil(anggotaRows.length / itemsPerPage));
  const totalPagesC = Math.max(1, Math.ceil(detailRows.length / itemsPerPage));

  useEffect(() => {
    setPageA((p) => Math.min(Math.max(1, p), totalPagesA));
  }, [groups.length, itemsPerPage, totalPagesA]);

  useEffect(() => {
    setPageB((p) => Math.min(Math.max(1, p), totalPagesB));
  }, [anggotaRows.length, itemsPerPage, totalPagesB]);

  useEffect(() => {
    setPageC((p) => Math.min(Math.max(1, p), totalPagesC));
  }, [detailRows.length, itemsPerPage, totalPagesC]);

  const startA = (pageA - 1) * itemsPerPage;
  const paginatedGroups = groups.slice(startA, startA + itemsPerPage);

  const startB = (pageB - 1) * itemsPerPage;
  const paginatedAnggota = anggotaRows.slice(startB, startB + itemsPerPage);

  const startC = (pageC - 1) * itemsPerPage;
  const paginatedDetail = detailRows.slice(startC, startC + itemsPerPage);

  const searchField = (
    <div className="relative min-w-0 w-full">
      <Search
        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400"
        aria-hidden
      />
      <input
        type="search"
        value={draftSearch}
        onChange={(e) => setDraftSearch(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            applySearchFromInput();
          }
        }}
        placeholder="Cari data kunjungan"
        className={FILTER_INPUT_CLASS}
        enterKeyHint="search"
      />
    </div>
  );

  return (
    <div className="flex flex-col flex-1 min-h-0 bg-gradient-to-b from-gray-50 to-white">
      <div className="shrink-0 px-4 pt-4 pb-3 space-y-2">
        {level === "A" ? (
          <div className="flex items-center gap-2">
            <div className="min-w-0 flex-1">{searchField}</div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleExportPDF}
                disabled={isExporting}
                className={`${EXPORT_BTN_CLASS} bg-red-500 hover:bg-red-600 text-white`}
                title="Export PDF"
              >
                <FileText size={16} strokeWidth={2.5} />
              </button>
              <button
                type="button"
                onClick={handleExportExcel}
                disabled={isExporting}
                className={`${EXPORT_BTN_CLASS} bg-green-600 hover:bg-green-700 text-white`}
                title="Export Excel"
              >
                <Table size={16} strokeWidth={2.5} className="text-white" />
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={goBack}
                className="flex items-center gap-1 px-2 py-1.5 rounded-xl border border-gray-200 bg-white text-sm text-[#1e4070] shrink-0"
              >
                <ArrowLeft size={16} />
                Kembali
              </button>
              <div className="min-w-0">
                <h2 className="text-sm font-bold text-[#1e4070] truncate">
                  {level === "B" && `Anggota — ${selectedNamaKel}`}
                  {level === "C" && `Kunjungan — ${selectedNamaAgt}`}
                </h2>
                {level === "C" && (
                  <p className="text-[11px] text-gray-500 truncate">
                    {selectedIdKel} · {selectedNoAgt}
                  </p>
                )}
              </div>
            </div>
            {searchField}
          </>
        )}
      </div>

      <div className="flex-1 overflow-auto min-h-0 px-4 pb-6">
        <div className="bg-white rounded-2xl shadow-md border border-gray-100 overflow-hidden">
          <div className="overflow-x-auto">
            {level === "A" && (
              <table className="w-full text-xs">
                <thead className="bg-gradient-to-r from-amber-50 to-amber-100 border-b border-amber-200">
                  <tr>
                    {["ID Kelompok", "Nama Kelompok", "Frekuensi", "Aksi"].map((col) => (
                      <th key={col} className="px-3 py-2 text-left text-xs font-bold text-[#1e4070] whitespace-nowrap">
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={4} className="px-3 py-8 text-center text-sm text-gray-500">
                        Memuat…
                      </td>
                    </tr>
                  ) : groups.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-3 py-8 text-center text-sm text-gray-500">
                        {listError || "Tidak ada data kelompok dengan kunjungan."}
                      </td>
                    </tr>
                  ) : (
                    paginatedGroups.map((g) => (
                      <tr key={g.id_kel_sah} className="border-b border-gray-100">
                        <td className="px-3 py-3 text-gray-800 font-mono text-[11px]">{g.id_kel_sah}</td>
                        <td className="px-3 py-3 text-gray-800">{g.nama_kelompok || "—"}</td>
                        <td className="px-3 py-3 text-gray-800">{g.frekuensi}</td>
                        <td className="px-3 py-3">
                          <button
                            type="button"
                            onClick={() => openGroupDetail(g)}
                            className="px-3 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 rounded-lg hover:bg-emerald-100"
                          >
                            Detail
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            )}

            {level === "B" && (
              <table className="w-full text-xs">
                <thead className="bg-gradient-to-r from-amber-50 to-amber-100 border-b border-amber-200">
                  <tr>
                    {["Nama Anggota", "Frekuensi", "Tanggal terakhir", "Aksi"].map((col) => (
                      <th key={col} className="px-3 py-2 text-left text-xs font-bold text-[#1e4070] whitespace-nowrap">
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={4} className="px-3 py-8 text-center text-sm text-gray-500">
                        Memuat…
                      </td>
                    </tr>
                  ) : anggotaRows.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-3 py-8 text-center text-sm text-gray-500">
                        {listError || "Tidak ada anggota dengan kunjungan."}
                      </td>
                    </tr>
                  ) : (
                    paginatedAnggota.map((r) => (
                      <tr key={r.no_agt} className="border-b border-gray-100">
                        <td className="px-3 py-3 text-gray-800">{r.nama_anggota || r.no_agt}</td>
                        <td className="px-3 py-3 text-gray-800">{r.frekuensi}</td>
                        <td className="px-3 py-3 text-gray-800">{r.tanggal_terakhir ?? "—"}</td>
                        <td className="px-3 py-3">
                          <button
                            type="button"
                            onClick={() => openAnggotaDetail(r, selectedIdKel)}
                            className="px-3 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 rounded-lg hover:bg-emerald-100"
                          >
                            Detail
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            )}

            {level === "C" && (
              <table className="w-full text-xs">
                <thead className="bg-gradient-to-r from-amber-50 to-amber-100 border-b border-amber-200">
                  <tr>
                    {["No", "No Anggota", "Nama", "Tanggal", "Kegiatan", "Lat", "Lng", "Peta", "Foto"].map((col) => (
                      <th
                        key={col}
                        className="px-2 py-2 text-left text-xs font-bold text-[#1e4070] whitespace-nowrap"
                      >
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={9} className="px-3 py-8 text-center text-sm text-gray-500">
                        Memuat…
                      </td>
                    </tr>
                  ) : detailRows.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="px-3 py-8 text-center text-sm text-gray-500">
                        {listError || "Tidak ada baris kunjungan."}
                      </td>
                    </tr>
                  ) : (
                    paginatedDetail.map((item, index) => (
                      <tr key={item.id} className="border-b border-gray-100">
                        <td className="px-2 py-2 text-gray-700">{startC + index + 1}</td>
                        <td className="px-2 py-2 text-gray-700 font-mono">{item.noAnggota}</td>
                        <td className="px-2 py-2 text-gray-700">{item.namaAnggota ?? "—"}</td>
                        <td className="px-2 py-2 text-gray-700">{item.tanggal}</td>
                        <td className="px-2 py-2 text-gray-700">{item.kegiatan}</td>
                        <td className="px-2 py-2 text-gray-700">{item.latitude ?? "—"}</td>
                        <td className="px-2 py-2 text-gray-700">{item.longitude ?? "—"}</td>
                        <td className="px-2 py-2">
                          {typeof item.latitude === "number" && typeof item.longitude === "number" ? (
                            <button
                              type="button"
                              onClick={() =>
                                window.open(
                                  buildGoogleMapsUrl(item.latitude as number, item.longitude as number),
                                  "_blank",
                                  "noopener,noreferrer"
                                )
                              }
                              className="px-2 py-1 text-[10px] font-semibold text-emerald-700 bg-emerald-50 rounded-md"
                            >
                              Lihat peta
                            </button>
                          ) : (
                            "—"
                          )}
                        </td>
                        <td className="px-2 py-2">
                          {item.foto ? (
                            <button
                              type="button"
                              onClick={() => openImagePreview(item.foto)}
                              className="px-2 py-1 text-[10px] font-semibold text-blue-700 bg-blue-50 rounded-md"
                            >
                              Lihat
                            </button>
                          ) : (
                            "—"
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {!loading &&
          ((level === "A" && groups.length > 0) ||
            (level === "B" && anggotaRows.length > 0) ||
            (level === "C" && detailRows.length > 0)) && (
            <div className="mt-3 flex-shrink-0 border-t border-gray-200 pt-4">
              <div className="flex flex-col items-center gap-2.5">
                <div className="flex items-center gap-1.5">
                  <ItemsPerPageDropdown
                    id={
                      level === "A"
                        ? "kunjungan-admin-kelompok-page-size"
                        : level === "B"
                          ? "kunjungan-admin-anggota-page-size"
                          : "kunjungan-admin-detail-page-size"
                    }
                    value={itemsPerPage}
                    onChange={handleItemsPerPageChange}
                  />
                  <span className="text-[11px] text-[#999]">/ halaman</span>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      handleReportPageChange(
                        level === "A" ? setPageA : level === "B" ? setPageB : setPageC,
                        (level === "A" ? pageA : level === "B" ? pageB : pageC) - 1
                      )
                    }
                    disabled={(level === "A" ? pageA : level === "B" ? pageB : pageC) === 1}
                    className={`flex h-7 w-7 items-center justify-center rounded-md transition-all ${
                      (level === "A" ? pageA : level === "B" ? pageB : pageC) === 1
                        ? "cursor-not-allowed bg-[#f5f5f5] text-[#ccc]"
                        : "bg-[#1e4d7b] text-white hover:bg-[#163a5f] active:scale-95"
                    }`}
                  >
                    <ChevronLeft className="h-3.5 w-3.5" aria-hidden />
                  </button>
                  <div className="text-[14px] font-medium">
                    <span className="text-[var(--brand-orange-500)]">
                      {level === "A" ? pageA : level === "B" ? pageB : pageC}
                    </span>
                    <span className="mx-1 text-[#ccc]">/</span>
                    <span className="text-[#1e4d7b]">
                      {level === "A" ? totalPagesA : level === "B" ? totalPagesB : totalPagesC}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      handleReportPageChange(
                        level === "A" ? setPageA : level === "B" ? setPageB : setPageC,
                        (level === "A" ? pageA : level === "B" ? pageB : pageC) + 1
                      )
                    }
                    disabled={
                      (level === "A" ? pageA : level === "B" ? pageB : pageC) ===
                      (level === "A" ? totalPagesA : level === "B" ? totalPagesB : totalPagesC)
                    }
                    className={`flex h-7 w-7 items-center justify-center rounded-md transition-all ${
                      (level === "A" ? pageA : level === "B" ? pageB : pageC) ===
                      (level === "A" ? totalPagesA : level === "B" ? totalPagesB : totalPagesC)
                        ? "cursor-not-allowed bg-[#f5f5f5] text-[#ccc]"
                        : "bg-[#1e4d7b] text-white hover:bg-[#163a5f] active:scale-95"
                    }`}
                  >
                    <ChevronRight className="h-3.5 w-3.5" aria-hidden />
                  </button>
                </div>
              </div>
            </div>
          )}
      </div>

      {showImagePreview && (
        <div
          className="fixed inset-0 bg-black/60 z-[70] flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeImagePreview();
          }}
        >
          <div className="w-full max-w-[420px] bg-white rounded-2xl shadow-2xl overflow-hidden">
            <div className="px-4 py-3 border-b border-gray-200 flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#1e4070]">Preview Bukti Kunjungan</h3>
              <button type="button" onClick={closeImagePreview} className="p-1 rounded-md hover:bg-gray-100 text-sm">
                ✕
              </button>
            </div>
            <div className="p-4 bg-gray-50">
              {previewImageUrl ? (
                <img
                  src={previewImageUrl}
                  alt="Bukti"
                  className="w-full max-h-[70vh] object-contain rounded-lg bg-white"
                  onError={() => {
                    const next = previewCandidateIndex + 1;
                    if (next < previewCandidates.length) {
                      setPreviewCandidateIndex(next);
                      setPreviewImageUrl(previewCandidates[next] ?? null);
                      setPreviewLoadError(null);
                    } else {
                      setPreviewLoadError("Gagal memuat gambar.");
                    }
                  }}
                />
              ) : (
                <div className="py-8 text-center text-sm text-gray-500">
                  {previewLoadError || "Menyiapkan gambar…"}
                </div>
              )}
            </div>
            <div className="px-4 pb-4">
              <button
                type="button"
                onClick={closeImagePreview}
                className="w-full px-4 py-2.5 bg-[#1e4070] text-white rounded-xl text-sm font-semibold"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
