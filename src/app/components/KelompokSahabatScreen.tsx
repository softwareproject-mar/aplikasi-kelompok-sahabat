import { useEffect, useState } from "react";
import { 
  ArrowLeft, 
  Search, 
  Plus, 
  FileText, 
  FileSpreadsheet, 
  Edit, 
  Trash2,
  X,
} from "lucide-react";
import { CrudActionDialog } from "./shared/CrudActionDialog";
import { Button } from "./ui/button";
import { AppDatePicker } from "./ui/AppDatePicker";
import { StatusDropdownField } from "./ui/StatusDropdownField";
import { ItemsPerPageDropdown } from "./ui/ItemsPerPageDropdown";
import { RiwayatAktivitasContent } from "./RiwayatAktivitasContent";
import { DataKunjunganContent } from "./DataKunjunganContent";
import * as kelSahService from "../../services/kelSahService";
import { getKetuaKsList, KetuaKsItem } from "../../services/ketuaKsService";
import { getSekretarisKsList, SekretarisKsItem } from "../../services/sekretarisKsService";
import { getLoList, LoItem } from "../../services/dataLoService";
import { getAoList, AoItem } from "../../services/dataAoService";
import { getDataPengelolaList, DataPengelolaItem } from "../../services/dataPengelolaService";
import { formatApiErrorMessage } from "../../lib/apiResource";
import { saveBackendExportBlob } from "../../services/exportService";
import { toast } from "sonner";
import { useDebouncedValue } from "../../hooks/useDebouncedValue";

// Types
interface KelompokData {
  id: string;
  idKelompok: string;
  namaKelompok: string;
  idKetua: string;
  idSekretaris: string;
  idLO: string;
  idAO: string;
  alamat: string;
  status: string;
  tanggalStatus: string;
  idPengelola: string;
}

interface KelompokSahabatScreenProps {
  onBack: () => void;
  /** Tab yang ditampilkan saat pertama kali buka (dari bottom nav Riwayat atau menu Kunjungan). */
  initialContentTab?: "kelompok" | "riwayat" | "kunjungan";
  /** Hanya tampilkan konten tab ini (tanpa tab bar & tombol aksi), dipakai dari menu Riwayat / Kunjungan. */
  standaloneContentTab?: "riwayat" | "kunjungan";
}

/** Pemisah tampilan "ID Pengelola – Nama" di input (bukan data API). */
const PENGEL_LABEL_SEP = " – ";

function parseIdPengelolaFromInput(raw: string): string {
  const t = raw.trim();
  const i = t.indexOf(PENGEL_LABEL_SEP);
  if (i !== -1) return t.slice(0, i).trim();
  return t;
}

const STATUS_OPTIONS = [
  { value: "A", label: "Aktif" },
  { value: "B", label: "Blokir" },
  { value: "N", label: "Non Aktif" },
] as const;

function normalizeStatus(code: string): string {
  return STATUS_OPTIONS.some((opt) => opt.value === code) ? code : "A";
}

function getStatusLabel(code: string): string {
  const option = STATUS_OPTIONS.find((opt) => opt.value === code);
  return option?.label ?? code ?? "";
}

/** Gaya satu paket untuk input teks & select di form kelompok */
const FORM_FIELD_INPUT_CLASS =
  "w-full px-4 py-2.5 bg-white rounded-xl border border-gray-200 text-sm text-gray-700 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-amber-500/35 focus:border-amber-500 transition-shadow";

/** Panel dropdown pencarian (dibuka ke bawah, sama untuk Ketua / Sekre / LO / AO / Pengelola) */
const FORM_SEARCH_DROPDOWN_CLASS =
  "absolute left-0 right-0 top-full z-[80] mt-1 bg-white border border-amber-100 rounded-xl shadow-lg ring-1 ring-black/[0.04] max-h-52 overflow-y-auto";

const FORM_OPTION_ROW_CLASS =
  "w-full px-4 py-2.5 text-left text-sm hover:bg-amber-50/90 transition-colors flex flex-col border-b border-gray-50 last:border-b-0";

const FORM_LABEL_CLASS = "mb-1.5 block text-xs font-semibold text-[#1e4070]";

export function KelompokSahabatScreen({ onBack, initialContentTab = "kelompok", standaloneContentTab }: KelompokSahabatScreenProps) {
  // States
  const [contentTab, setContentTab] = useState<"kelompok" | "riwayat" | "kunjungan">(initialContentTab);
  const [kelompokData, setKelompokData] = useState<KelompokData[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(20);
  const [lastPage, setLastPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const debouncedSearch = useDebouncedValue(searchQuery);
  const [showAddForm, setShowAddForm] = useState(false);
  const [showEditForm, setShowEditForm] = useState(false);
  const [editingKelompok, setEditingKelompok] = useState<KelompokData | null>(null);
  const [showAddConfirmDialog, setShowAddConfirmDialog] = useState(false);
  const [showEditConfirmDialog, setShowEditConfirmDialog] = useState(false);
  const [showDeleteConfirmDialog, setShowDeleteConfirmDialog] = useState(false);
  const [showAddSuccessDialog, setShowAddSuccessDialog] = useState(false);
  const [showEditSuccessDialog, setShowEditSuccessDialog] = useState(false);
  const [showDeleteSuccessDialog, setShowDeleteSuccessDialog] = useState(false);
  const [kelompokToDelete, setKelompokToDelete] = useState<KelompokData | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [isExporting, setIsExporting] = useState(false);

  // Form data
  const [formData, setFormData] = useState({
    namaKelompok: "",
    idKetua: "",
    idSekretaris: "",
    idLO: "",
    idAO: "",
    alamat: "",
    status: "A",
    tanggalStatus: "",
    idPengelola: "",
  });

  // Autocomplete states
  const [showKetuaDropdown, setShowKetuaDropdown] = useState(false);
  const [showSekretarisDropdown, setShowSekretarisDropdown] = useState(false);
  const [showLODropdown, setShowLODropdown] = useState(false);
  const [showAODropdown, setShowAODropdown] = useState(false);
  const [showPengelolaDropdown, setShowPengelolaDropdown] = useState(false);
  /** Teks di field ID Pengelola (bisa "ID – Nama" setelah pilih autocomplete). */
  const [pengelolaSearch, setPengelolaSearch] = useState("");
  const [saving, setSaving] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Backend autocomplete options
  const [ketuaOptions, setKetuaOptions] = useState<KetuaKsItem[]>([]);
  const [sekretarisOptions, setSekretarisOptions] = useState<SekretarisKsItem[]>([]);
  const [loOptions, setLoOptions] = useState<LoItem[]>([]);
  const [aoOptions, setAoOptions] = useState<AoItem[]>([]);
  const [pengelolaOptions, setPengelolaOptions] = useState<DataPengelolaItem[]>([]);
  const [loadingKetuaOptions, setLoadingKetuaOptions] = useState(false);
  const [loadingSekretarisOptions, setLoadingSekretarisOptions] = useState(false);
  const [loadingLoOptions, setLoadingLoOptions] = useState(false);
  const [loadingAoOptions, setLoadingAoOptions] = useState(false);
  const [loadingPengelolaOptions, setLoadingPengelolaOptions] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        setLoading(true);
        setError(null);
        const res = await kelSahService.getKelSahList({
          page: currentPage,
          per_page: itemsPerPage,
          search: debouncedSearch.trim() || undefined,
        });
        if (cancelled) return;

        setLastPage(res.meta?.last_page ?? 1);
        setTotalItems(res.meta?.total ?? res.items.length);
        setKelompokData(
          res.items.map((row) => ({
            id: row.id,
            idKelompok: row.idKelompok,
            namaKelompok: row.namaKelompok,
            idKetua: row.idKetua,
            idSekretaris: row.idSekretaris,
            idLO: row.idLO,
            idAO: row.idAO,
            alamat: row.alamat,
            status: row.status,
            tanggalStatus: row.tanggalStatus,
            idPengelola: row.idPengelola,
          }))
        );
      } catch (e: any) {
        if (!cancelled) {
          setError(
            e?.body?.message ||
              "Gagal memuat data kelompok sahabat. Silakan coba lagi."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, [currentPage, itemsPerPage, debouncedSearch, refreshKey]);

  const shouldQueryAutocomplete = (value: string) => value.trim().length >= 3;

  const loadKetuaOptions = async (keyword: string) => {
    if (!shouldQueryAutocomplete(keyword)) {
      setKetuaOptions([]);
      return;
    }
    try {
      setLoadingKetuaOptions(true);
      const res = await getKetuaKsList({ per_page: 20, search: keyword });
      setKetuaOptions(res.items);
    } catch (e) {
      console.error("Failed to load ketua options", e);
      setKetuaOptions([]);
    } finally {
      setLoadingKetuaOptions(false);
    }
  };

  const loadSekretarisOptions = async (keyword: string) => {
    if (!shouldQueryAutocomplete(keyword)) {
      setSekretarisOptions([]);
      return;
    }
    try {
      setLoadingSekretarisOptions(true);
      const res = await getSekretarisKsList({ per_page: 20, search: keyword });
      setSekretarisOptions(res.items);
    } catch (e) {
      console.error("Failed to load sekretaris options", e);
      setSekretarisOptions([]);
    } finally {
      setLoadingSekretarisOptions(false);
    }
  };

  const loadLoOptions = async (keyword: string) => {
    if (!shouldQueryAutocomplete(keyword)) {
      setLoOptions([]);
      return;
    }
    try {
      setLoadingLoOptions(true);
      const res = await getLoList({ per_page: 20, search: keyword });
      setLoOptions(res.items);
    } catch (e) {
      console.error("Failed to load LO options", e);
      setLoOptions([]);
    } finally {
      setLoadingLoOptions(false);
    }
  };

  const loadAoOptions = async (keyword: string) => {
    if (!shouldQueryAutocomplete(keyword)) {
      setAoOptions([]);
      return;
    }
    try {
      setLoadingAoOptions(true);
      const res = await getAoList({ per_page: 20, search: keyword });
      setAoOptions(res.items);
    } catch (e) {
      console.error("Failed to load AO options", e);
      setAoOptions([]);
    } finally {
      setLoadingAoOptions(false);
    }
  };

  const loadPengelolaOptions = async (keyword: string) => {
    if (!shouldQueryAutocomplete(keyword)) {
      setPengelolaOptions([]);
      return;
    }
    try {
      setLoadingPengelolaOptions(true);
      const res = await getDataPengelolaList({ per_page: 20, search: keyword });
      setPengelolaOptions(res.items);
    } catch (e) {
      console.error("Failed to load pengelola options", e);
      setPengelolaOptions([]);
    } finally {
      setLoadingPengelolaOptions(false);
    }
  };

  const filteredKelompokData = kelompokData;

  // Handle add kelompok
  const handleAddKelompok = async () => {
    try {
      setSaving(true);
      setSubmitError(null);
      await kelSahService.createKelSah({
        namaKelompok: formData.namaKelompok,
        idKetua: formData.idKetua,
        idSekretaris: formData.idSekretaris,
        idLO: formData.idLO,
        idAO: formData.idAO,
        alamat: formData.alamat,
        status: formData.status,
        tanggalStatus: formData.tanggalStatus,
        idPengelola: formData.idPengelola,
      });
      setShowAddConfirmDialog(false);
      setShowAddSuccessDialog(true);
      setCurrentPage(1);
      setRefreshKey((v) => v + 1);
    } catch (e) {
      setSubmitError(formatApiErrorMessage(e));
      setShowAddConfirmDialog(false);
    } finally {
      setSaving(false);
    }
  };

  // Handle edit kelompok
  const handleEditKelompok = async () => {
    if (!editingKelompok) return;
    try {
      setSaving(true);
      setSubmitError(null);
      await kelSahService.updateKelSah(editingKelompok.idKelompok, {
        namaKelompok: formData.namaKelompok,
        idKetua: formData.idKetua,
        idSekretaris: formData.idSekretaris,
        idLO: formData.idLO,
        idAO: formData.idAO,
        alamat: formData.alamat,
        status: formData.status,
        tanggalStatus: formData.tanggalStatus,
        idPengelola: formData.idPengelola,
      });
      setShowEditConfirmDialog(false);
      setShowEditSuccessDialog(true);
      setRefreshKey((v) => v + 1);
    } catch (e) {
      setSubmitError(formatApiErrorMessage(e));
      setShowEditConfirmDialog(false);
    } finally {
      setSaving(false);
    }
  };

  // Handle delete kelompok
  const handleDeleteKelompok = async () => {
    if (!kelompokToDelete) return;
    try {
      setSaving(true);
      setSubmitError(null);
      await kelSahService.deleteKelSah(kelompokToDelete.idKelompok);
      setShowDeleteConfirmDialog(false);
      setShowDeleteSuccessDialog(true);
      setKelompokToDelete(null);
      setCurrentPage(1);
      setRefreshKey((v) => v + 1);
    } catch (e) {
      setSubmitError(formatApiErrorMessage(e));
      setShowDeleteConfirmDialog(false);
    } finally {
      setSaving(false);
    }
  };

  // Reset form
  const resetForm = () => {
    setFormData({
      namaKelompok: "",
      idKetua: "",
      idSekretaris: "",
      idLO: "",
      idAO: "",
      alamat: "",
      status: "A",
      tanggalStatus: "",
      idPengelola: "",
    });
    setShowKetuaDropdown(false);
    setShowSekretarisDropdown(false);
    setShowLODropdown(false);
    setShowAODropdown(false);
    setShowPengelolaDropdown(false);
    setPengelolaSearch("");
    setSubmitError(null);
  };

  const closeKelompokForm = () => {
    resetForm();
    setShowAddForm(false);
    setShowEditForm(false);
    setEditingKelompok(null);
  };

  // Export handlers
  const handleExportPDF = async () => {
    if (filteredKelompokData.length === 0) {
      toast.error("Tidak ada data untuk diexport");
      return;
    }
    setIsExporting(true);
    try {
      const { blob, filename } = await kelSahService.exportKelSahPdf({
        search: debouncedSearch.trim() || undefined,
      });
      await saveBackendExportBlob(blob, filename, "application/pdf");
    } catch (error: any) {
      toast.error(error?.message || "Gagal export PDF Kelompok Sahabat.");
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportExcel = async () => {
    if (filteredKelompokData.length === 0) {
      toast.error("Tidak ada data untuk diexport");
      return;
    }
    setIsExporting(true);
    try {
      const { blob, filename } = await kelSahService.exportKelSahExcel({
        search: debouncedSearch.trim() || undefined,
      });
      await saveBackendExportBlob(
        blob,
        filename,
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
      );
    } catch (error: any) {
      toast.error(error?.message || "Gagal export Excel Kelompok Sahabat.");
    } finally {
      setIsExporting(false);
    }
  };

  const effectiveContentTab = standaloneContentTab ?? contentTab;
  const headerTitle =
    standaloneContentTab === "riwayat"
      ? "Riwayat Aktivitas"
      : standaloneContentTab === "kunjungan"
        ? "Data Kunjungan"
        : "Kelompok Sahabat";

  return (
      <div className="flex min-h-0 w-full flex-1 flex-col bg-gradient-to-br from-blue-50 via-white to-amber-50">
      {/* Header */}
      <div className="app-brand-screen-header shadow-md">
        <div className="absolute top-0 right-0 w-32 h-32 rounded-full opacity-20 -translate-y-16 translate-x-16" style={{ backgroundColor: 'var(--brand-orange-300)' }}></div>
        <div className="absolute bottom-0 left-0 w-24 h-24 rounded-full opacity-10 translate-y-12 -translate-x-12" style={{ backgroundColor: 'var(--brand-orange-600)' }}></div>
        
        <div className="px-4 relative z-10 w-full">
          <div className="flex items-center justify-center h-14">
            {/* Back Button */}
            <button
              onClick={onBack}
              className="absolute left-4 w-10 h-10 flex items-center justify-center transition-colors active:scale-95"
            >
              <ArrowLeft size={24} className="text-[#1e4070]" strokeWidth={2.5} />
            </button>
            
            {/* Title - Centered */}
            <h1 className="text-2xl font-bold text-[#1e4070] text-center">
              {headerTitle}
            </h1>
          </div>
        </div>
      </div>

      {/* Action Buttons Area - hanya untuk Kelompok Sahabat (bukan standalone) */}
      {effectiveContentTab === "kelompok" && (
      <div className="px-4 pt-4 pb-3">
        <div className="flex items-center justify-between gap-2">
          {/* Tambah Button - Compact size */}
          <Button
            onClick={() => {
              resetForm();
              setShowAddForm(true);
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 h-9 bg-[#1e4070] hover:bg-[#2a5294] text-white rounded-xl text-sm transition-all active:scale-95"
          >
            <Plus size={16} strokeWidth={2.5} />
            <span className="font-medium">Tambah</span>
          </Button>

          {/* Export Buttons - Compact icons only */}
          <div className="flex items-center gap-2">
            <button
              onClick={handleExportPDF}
              disabled={isExporting}
              className="w-9 h-9 flex items-center justify-center bg-red-500 hover:bg-red-600 text-white rounded-xl transition-all active:scale-95 disabled:opacity-60 disabled:cursor-not-allowed"
              title="Export PDF"
            >
              <FileText size={16} strokeWidth={2.5} />
            </button>
            <button
              onClick={handleExportExcel}
              disabled={isExporting}
              className="w-9 h-9 flex items-center justify-center bg-green-600 hover:bg-green-700 text-white rounded-xl transition-all active:scale-95 disabled:opacity-60 disabled:cursor-not-allowed"
              title="Export Excel"
            >
              <FileSpreadsheet size={16} strokeWidth={2.5} />
            </button>
          </div>
        </div>
      </div>
      )}

      {/* Main Content */}
      <div
        className={`flex min-h-0 flex-1 flex-col ${
          effectiveContentTab === "kelompok"
            ? "overflow-y-auto px-4 pb-4"
            : effectiveContentTab === "riwayat"
              ? "min-h-0 flex-1 flex-col overflow-y-auto"
              : "overflow-hidden"
        }`}
      >
        {effectiveContentTab === "kelompok" && (showAddForm || showEditForm) && (
          <div className="mb-4 shrink-0 rounded-2xl border border-amber-100/80 bg-white p-4 shadow-md overflow-visible">
            <div className="mb-4 flex items-start justify-between gap-3">
              <h2 className="text-lg font-bold text-[#1e4070]">
                {showEditForm ? "Ubah Kelompok Sahabat" : "Tambah Kelompok Sahabat"}
              </h2>
              <button
                type="button"
                onClick={closeKelompokForm}
                className="rounded-lg p-2 text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-700"
                aria-label="Tutup form"
              >
                <X size={20} strokeWidth={2.2} />
              </button>
            </div>

            {submitError ? (
              <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {submitError}
              </div>
            ) : null}

            <div className="grid grid-cols-1 gap-4">
              <div>
                <label className={FORM_LABEL_CLASS} htmlFor="ks-nama-kelompok">
                  Nama Kelompok
                </label>
                <input
                  id="ks-nama-kelompok"
                  type="text"
                  value={formData.namaKelompok}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, namaKelompok: e.target.value }))
                  }
                  placeholder="Nama kelompok sahabat"
                  className={FORM_FIELD_INPUT_CLASS}
                  autoComplete="off"
                />
              </div>

              <div className="relative">
                <label className={FORM_LABEL_CLASS} htmlFor="ks-ketua">
                  Ketua KS (ID)
                </label>
                <p className="mb-1 text-[11px] text-gray-500">Ketik minimal 3 karakter untuk mencari.</p>
                <input
                  id="ks-ketua"
                  type="text"
                  value={formData.idKetua}
                  onChange={(e) => {
                    const v = e.target.value;
                    setFormData((p) => ({ ...p, idKetua: v }));
                    void loadKetuaOptions(v);
                    setShowKetuaDropdown(true);
                  }}
                  onFocus={() => setShowKetuaDropdown(true)}
                  onBlur={() => {
                    window.setTimeout(() => setShowKetuaDropdown(false), 180);
                  }}
                  placeholder="Cari ID / nama ketua"
                  className={FORM_FIELD_INPUT_CLASS}
                  autoComplete="off"
                />
                {showKetuaDropdown ? (
                  <div className={FORM_SEARCH_DROPDOWN_CLASS} role="listbox">
                    {loadingKetuaOptions ? (
                      <div className="px-4 py-3 text-sm text-gray-500">Memuat…</div>
                    ) : ketuaOptions.length === 0 ? (
                      <div className="px-4 py-3 text-sm text-gray-500">
                        {shouldQueryAutocomplete(formData.idKetua)
                          ? "Tidak ada data yang cocok."
                          : "Ketik minimal 3 karakter untuk mencari."}
                      </div>
                    ) : (
                      ketuaOptions.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          role="option"
                          className={FORM_OPTION_ROW_CLASS}
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => {
                            setFormData((p) => ({ ...p, idKetua: item.idKetua }));
                            setShowKetuaDropdown(false);
                          }}
                        >
                          <span className="font-medium text-gray-800">{item.idKetua}</span>
                          <span className="text-xs text-gray-600">{item.nama || "—"}</span>
                          {item.status ? (
                            <span className="mt-0.5 text-[10px] font-medium text-amber-800/90">
                              Stat: {getStatusLabel(item.status)}
                            </span>
                          ) : null}
                        </button>
                      ))
                    )}
                  </div>
                ) : null}
              </div>

              <div className="relative">
                <label className={FORM_LABEL_CLASS} htmlFor="ks-sekre">
                  Sekretaris KS (ID)
                </label>
                <p className="mb-1 text-[11px] text-gray-500">Ketik minimal 3 karakter untuk mencari.</p>
                <input
                  id="ks-sekre"
                  type="text"
                  value={formData.idSekretaris}
                  onChange={(e) => {
                    const v = e.target.value;
                    setFormData((p) => ({ ...p, idSekretaris: v }));
                    void loadSekretarisOptions(v);
                    setShowSekretarisDropdown(true);
                  }}
                  onFocus={() => setShowSekretarisDropdown(true)}
                  onBlur={() => {
                    window.setTimeout(() => setShowSekretarisDropdown(false), 180);
                  }}
                  placeholder="Cari ID / nama sekretaris"
                  className={FORM_FIELD_INPUT_CLASS}
                  autoComplete="off"
                />
                {showSekretarisDropdown ? (
                  <div className={FORM_SEARCH_DROPDOWN_CLASS} role="listbox">
                    {loadingSekretarisOptions ? (
                      <div className="px-4 py-3 text-sm text-gray-500">Memuat…</div>
                    ) : sekretarisOptions.length === 0 ? (
                      <div className="px-4 py-3 text-sm text-gray-500">
                        {shouldQueryAutocomplete(formData.idSekretaris)
                          ? "Tidak ada data yang cocok."
                          : "Ketik minimal 3 karakter untuk mencari."}
                      </div>
                    ) : (
                      sekretarisOptions.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          role="option"
                          className={FORM_OPTION_ROW_CLASS}
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => {
                            setFormData((p) => ({ ...p, idSekretaris: item.idSekretaris }));
                            setShowSekretarisDropdown(false);
                          }}
                        >
                          <span className="font-medium text-gray-800">{item.idSekretaris}</span>
                          <span className="text-xs text-gray-600">{item.nama || "—"}</span>
                          {item.status ? (
                            <span className="mt-0.5 text-[10px] font-medium text-amber-800/90">
                              Stat: {getStatusLabel(item.status)}
                            </span>
                          ) : null}
                        </button>
                      ))
                    )}
                  </div>
                ) : null}
              </div>

              <div className="relative">
                <label className={FORM_LABEL_CLASS} htmlFor="ks-lo">
                  Data LO (ID)
                </label>
                <p className="mb-1 text-[11px] text-gray-500">Ketik minimal 3 karakter untuk mencari.</p>
                <input
                  id="ks-lo"
                  type="text"
                  value={formData.idLO}
                  onChange={(e) => {
                    const v = e.target.value;
                    setFormData((p) => ({ ...p, idLO: v }));
                    void loadLoOptions(v);
                    setShowLODropdown(true);
                  }}
                  onFocus={() => setShowLODropdown(true)}
                  onBlur={() => {
                    window.setTimeout(() => setShowLODropdown(false), 180);
                  }}
                  placeholder="Cari ID / nama LO"
                  className={FORM_FIELD_INPUT_CLASS}
                  autoComplete="off"
                />
                {showLODropdown ? (
                  <div className={FORM_SEARCH_DROPDOWN_CLASS} role="listbox">
                    {loadingLoOptions ? (
                      <div className="px-4 py-3 text-sm text-gray-500">Memuat…</div>
                    ) : loOptions.length === 0 ? (
                      <div className="px-4 py-3 text-sm text-gray-500">
                        {shouldQueryAutocomplete(formData.idLO)
                          ? "Tidak ada data yang cocok."
                          : "Ketik minimal 3 karakter untuk mencari."}
                      </div>
                    ) : (
                      loOptions.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          role="option"
                          className={FORM_OPTION_ROW_CLASS}
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => {
                            setFormData((p) => ({ ...p, idLO: item.idLO }));
                            setShowLODropdown(false);
                          }}
                        >
                          <span className="font-medium text-gray-800">{item.idLO}</span>
                          <span className="text-xs text-gray-600">{item.nama || "—"}</span>
                          {item.status ? (
                            <span className="mt-0.5 text-[10px] font-medium text-amber-800/90">
                              Stat: {getStatusLabel(item.status)}
                            </span>
                          ) : null}
                        </button>
                      ))
                    )}
                  </div>
                ) : null}
              </div>

              <div className="relative">
                <label className={FORM_LABEL_CLASS} htmlFor="ks-ao">
                  Data AO (ID)
                </label>
                <p className="mb-1 text-[11px] text-gray-500">Ketik minimal 3 karakter untuk mencari.</p>
                <input
                  id="ks-ao"
                  type="text"
                  value={formData.idAO}
                  onChange={(e) => {
                    const v = e.target.value;
                    setFormData((p) => ({ ...p, idAO: v }));
                    void loadAoOptions(v);
                    setShowAODropdown(true);
                  }}
                  onFocus={() => setShowAODropdown(true)}
                  onBlur={() => {
                    window.setTimeout(() => setShowAODropdown(false), 180);
                  }}
                  placeholder="Cari ID / nama AO"
                  className={FORM_FIELD_INPUT_CLASS}
                  autoComplete="off"
                />
                {showAODropdown ? (
                  <div className={FORM_SEARCH_DROPDOWN_CLASS} role="listbox">
                    {loadingAoOptions ? (
                      <div className="px-4 py-3 text-sm text-gray-500">Memuat…</div>
                    ) : aoOptions.length === 0 ? (
                      <div className="px-4 py-3 text-sm text-gray-500">
                        {shouldQueryAutocomplete(formData.idAO)
                          ? "Tidak ada data yang cocok."
                          : "Ketik minimal 3 karakter untuk mencari."}
                      </div>
                    ) : (
                      aoOptions.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          role="option"
                          className={FORM_OPTION_ROW_CLASS}
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => {
                            setFormData((p) => ({ ...p, idAO: item.idAO }));
                            setShowAODropdown(false);
                          }}
                        >
                          <span className="font-medium text-gray-800">{item.idAO}</span>
                          <span className="text-xs text-gray-600">{item.nama || "—"}</span>
                          {item.status ? (
                            <span className="mt-0.5 text-[10px] font-medium text-amber-800/90">
                              Stat: {getStatusLabel(item.status)}
                            </span>
                          ) : null}
                        </button>
                      ))
                    )}
                  </div>
                ) : null}
              </div>

              <div className="relative">
                <label className={FORM_LABEL_CLASS} htmlFor="ks-pengelola">
                  Pengelola (ID)
                </label>
                <p className="mb-1 text-[11px] text-gray-500">Ketik minimal 3 karakter untuk mencari.</p>
                <input
                  id="ks-pengelola"
                  type="text"
                  value={pengelolaSearch}
                  onChange={(e) => {
                    const v = e.target.value;
                    setPengelolaSearch(v);
                    setFormData((p) => ({
                      ...p,
                      idPengelola: parseIdPengelolaFromInput(v),
                    }));
                    void loadPengelolaOptions(v);
                    setShowPengelolaDropdown(true);
                  }}
                  onFocus={() => setShowPengelolaDropdown(true)}
                  onBlur={() => {
                    window.setTimeout(() => setShowPengelolaDropdown(false), 180);
                  }}
                  placeholder="Cari ID / nama pengelola"
                  className={FORM_FIELD_INPUT_CLASS}
                  autoComplete="off"
                />
                {showPengelolaDropdown ? (
                  <div className={FORM_SEARCH_DROPDOWN_CLASS} role="listbox">
                    {loadingPengelolaOptions ? (
                      <div className="px-4 py-3 text-sm text-gray-500">Memuat…</div>
                    ) : pengelolaOptions.length === 0 ? (
                      <div className="px-4 py-3 text-sm text-gray-500">
                        {shouldQueryAutocomplete(pengelolaSearch)
                          ? "Tidak ada data yang cocok."
                          : "Ketik minimal 3 karakter untuk mencari."}
                      </div>
                    ) : (
                      pengelolaOptions.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          role="option"
                          className={FORM_OPTION_ROW_CLASS}
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => {
                            setFormData((p) => ({ ...p, idPengelola: item.idPengelola }));
                            setPengelolaSearch(
                              item.nama && item.nama.trim() !== ""
                                ? `${item.idPengelola}${PENGEL_LABEL_SEP}${item.nama}`
                                : item.idPengelola
                            );
                            setShowPengelolaDropdown(false);
                          }}
                        >
                          <span className="font-medium text-gray-800">{item.idPengelola}</span>
                          <span className="text-xs text-gray-600">{item.nama || "—"}</span>
                        </button>
                      ))
                    )}
                  </div>
                ) : null}
              </div>

              <div>
                <label className={FORM_LABEL_CLASS} htmlFor="ks-alamat">
                  Alamat
                </label>
                <textarea
                  id="ks-alamat"
                  value={formData.alamat}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, alamat: e.target.value }))
                  }
                  placeholder="Alamat kelompok"
                  rows={3}
                  className={`${FORM_FIELD_INPUT_CLASS} min-h-[88px] resize-y`}
                />
              </div>

              <StatusDropdownField
                id="ks-status-kelompok"
                label="Status kelompok"
                labelClassName={FORM_LABEL_CLASS}
                value={formData.status}
                onChange={(v) =>
                  setFormData((p) => ({ ...p, status: v }))
                }
                options={[...STATUS_OPTIONS]}
              />

              <AppDatePicker
                label="Tanggal status"
                value={formData.tanggalStatus ? formData.tanggalStatus : null}
                onChange={(v) =>
                  setFormData((p) => ({ ...p, tanggalStatus: v ?? "" }))
                }
              />
            </div>

            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={closeKelompokForm}
                className="w-full rounded-xl border-gray-200 sm:w-auto"
              >
                Batal
              </Button>
              <Button
                type="button"
                onClick={() =>
                  showEditForm
                    ? setShowEditConfirmDialog(true)
                    : setShowAddConfirmDialog(true)
                }
                className="w-full rounded-xl bg-[#1e4070] text-white hover:bg-[#2a5294] sm:w-auto"
              >
                Simpan
              </Button>
            </div>
          </div>
        )}

        {effectiveContentTab === "kelompok" && !showAddForm && !showEditForm && (
          <>
            {/* Search Bar */}
            <div className="relative mb-4">
              <Search
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <input
                type="text"
                placeholder="Cari kelompok sahabat"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full pl-10 pr-4 py-2.5 bg-white rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500 shadow-sm"
              />
            </div>

            {/* Tabel kelompok sahabat */}
            <div className="bg-white rounded-2xl shadow-md border border-gray-100 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-gradient-to-r from-amber-50 to-amber-100 border-b border-amber-200">
                    <tr>
                      {[
                        "No",
                        "ID Kelompok",
                        "Nama Kelompok",
                        "ID Ketua",
                        "ID Sekretaris",
                        "ID LO",
                        "ID AO",
                        "ID Pengelola",
                        "Status",
                        "Tanggal Status",
                        "Aksi",
                      ].map((col) => (
                        <th
                          key={col}
                          className={`px-3 py-2 text-xs font-bold text-[#1e4070] whitespace-nowrap ${
                            col === "Aksi" ? "text-center" : "text-left"
                          }`}
                        >
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {filteredKelompokData.length === 0 ? (
                      <tr>
                        <td colSpan={11} className="px-3 py-8 text-center text-sm text-gray-500">
                          {loading
                            ? "Memuat data kelompok sahabat..."
                            : error || "Tidak ada data yang ditemukan"}
                        </td>
                      </tr>
                    ) : (
                      filteredKelompokData.map((kelompok, index) => (
                        <tr key={kelompok.id} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                          <td className="px-3 py-3 text-gray-700">
                            {(currentPage - 1) * itemsPerPage + index + 1}
                          </td>
                          <td className="px-3 py-3 text-gray-700 font-medium">{kelompok.idKelompok}</td>
                          <td className="px-3 py-3 text-gray-700">{kelompok.namaKelompok || "-"}</td>
                          <td className="px-3 py-3 text-gray-700">{kelompok.idKetua || "-"}</td>
                          <td className="px-3 py-3 text-gray-700">{kelompok.idSekretaris || "-"}</td>
                          <td className="px-3 py-3 text-gray-700">{kelompok.idLO || "-"}</td>
                          <td className="px-3 py-3 text-gray-700">{kelompok.idAO || "-"}</td>
                          <td className="px-3 py-3 text-gray-700">{kelompok.idPengelola || "-"}</td>
                          <td className="px-3 py-3 text-gray-700">
                            {getStatusLabel(kelompok.status || "") || "-"}
                          </td>
                          <td className="px-3 py-3 text-gray-700">{kelompok.tanggalStatus || "-"}</td>
                          <td className="px-3 py-3">
                            <div className="flex items-center justify-center gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingKelompok(kelompok);
                                  setFormData({
                                    namaKelompok: kelompok.namaKelompok,
                                    idKetua: kelompok.idKetua,
                                    idSekretaris: kelompok.idSekretaris,
                                    idLO: kelompok.idLO,
                                    idAO: kelompok.idAO,
                                    alamat: kelompok.alamat,
                                    status: normalizeStatus(kelompok.status || ""),
                                    tanggalStatus: kelompok.tanggalStatus,
                                    idPengelola: kelompok.idPengelola,
                                  });
                                  setPengelolaSearch(kelompok.idPengelola || "");
                                  setShowEditForm(true);
                                }}
                                className="p-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-600 transition-colors active:scale-95"
                              >
                                <Edit size={14} strokeWidth={2.2} />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setKelompokToDelete(kelompok);
                                  setShowDeleteConfirmDialog(true);
                                }}
                                className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 transition-colors active:scale-95"
                              >
                                <Trash2 size={14} strokeWidth={2.2} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
            <div className="mt-4">
              <div className="flex items-center justify-center px-4 py-3 border border-gray-100 rounded-xl bg-white">
                <div className="flex flex-col items-center gap-2.5">
                  <div className="flex items-center gap-1.5">
                    <ItemsPerPageDropdown
                      id="kelompok-page-size"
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
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      disabled={currentPage === 1 || loading}
                      className={`w-7 h-7 rounded-md flex items-center justify-center transition-all ${
                        currentPage === 1 || loading
                          ? "bg-[#f5f5f5] text-[#ccc] cursor-not-allowed"
                          : "bg-[#1e4d7b] text-white hover:bg-[#163a5f] active:scale-95"
                      }`}
                    >
                      {"<"}
                    </button>
                    <div className="text-[14px] font-medium">
                      <span className="text-[var(--brand-orange-500)]">{currentPage}</span>
                      <span className="text-[#ccc] mx-1">/</span>
                      <span className="text-[#1e4d7b]">{lastPage}</span>
                    </div>
                    <button
                      onClick={() => setCurrentPage((p) => Math.min(lastPage, p + 1))}
                      disabled={currentPage >= lastPage || loading}
                      className={`w-7 h-7 rounded-md flex items-center justify-center transition-all ${
                        currentPage >= lastPage || loading
                          ? "bg-[#f5f5f5] text-[#ccc] cursor-not-allowed"
                          : "bg-[#1e4d7b] text-white hover:bg-[#163a5f] active:scale-95"
                      }`}
                    >
                      {">"}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}

        {effectiveContentTab === "riwayat" && (
          <RiwayatAktivitasContent />
        )}

        {effectiveContentTab === "kunjungan" && (
          <div className="flex-1 flex flex-col min-h-0 px-4 pb-4">
            <DataKunjunganContent />
          </div>
        )}
      </div>

      <CrudActionDialog
        open={showAddConfirmDialog}
        onOpenChange={setShowAddConfirmDialog}
        variant="create-confirm"
        title="Simpan Data Kelompok"
        description={
          <>
            Apakah Anda yakin ingin menyimpan data kelompok{" "}
            <span className="font-semibold text-[#1e4070]">
              {formData.namaKelompok}
            </span>
            ?
          </>
        }
        onConfirm={handleAddKelompok}
        loading={saving}
      />

      <CrudActionDialog
        open={showAddSuccessDialog}
        onOpenChange={setShowAddSuccessDialog}
        variant="success"
        title="Data Berhasil Ditambahkan!"
        description="Data kelompok telah berhasil ditambahkan ke sistem."
        onConfirm={() => {
          setShowAddSuccessDialog(false);
          setShowAddForm(false);
          resetForm();
        }}
      />

      <CrudActionDialog
        open={showEditConfirmDialog}
        onOpenChange={setShowEditConfirmDialog}
        variant="update-confirm"
        title="Ubah Data Kelompok"
        confirmLabel="Simpan"
        description={
          <>
            Apakah Anda yakin ingin menyimpan perubahan data kelompok{" "}
            <span className="font-semibold text-[#1e4070]">
              {formData.namaKelompok}
            </span>
            ?
          </>
        }
        onConfirm={handleEditKelompok}
        loading={saving}
      />

      <CrudActionDialog
        open={showEditSuccessDialog}
        onOpenChange={setShowEditSuccessDialog}
        variant="success"
        title="Data Berhasil Diperbarui!"
        description="Perubahan data kelompok telah berhasil disimpan."
        onConfirm={() => {
          setShowEditSuccessDialog(false);
          setShowEditForm(false);
          setEditingKelompok(null);
          resetForm();
        }}
      />

      <CrudActionDialog
        open={showDeleteConfirmDialog}
        onOpenChange={setShowDeleteConfirmDialog}
        variant="delete-confirm"
        title="Hapus Data Kelompok"
        description={
          <>
            Apakah Anda yakin ingin menghapus data kelompok{" "}
            <span className="font-semibold text-[#1e4070]">
              {kelompokToDelete?.namaKelompok}
            </span>
            ? Tindakan ini tidak dapat dibatalkan.
          </>
        }
        onConfirm={handleDeleteKelompok}
        loading={saving}
      />

      <CrudActionDialog
        open={showDeleteSuccessDialog}
        onOpenChange={setShowDeleteSuccessDialog}
        variant="success"
        title="Data Berhasil Dihapus!"
        description="Data kelompok telah berhasil dihapus dari sistem."
        onConfirm={() => setShowDeleteSuccessDialog(false)}
      />
    </div>
  );
}
