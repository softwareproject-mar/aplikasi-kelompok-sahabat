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
import {
  getLoList,
  createLo,
  updateLo,
  deleteLo,
  exportLoExcel,
  exportLoPdf,
  LoItem,
} from "../../services/dataLoService";
import { saveBackendExportBlob } from "../../services/exportService";
import { toast } from "sonner";
import { getAnggotaList, AnggotaDto } from "../../services/anggotaService";
import { formatApiErrorMessage } from "../../lib/apiResource";
import { useDebouncedValue } from "../../hooks/useDebouncedValue";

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

interface LODataScreenProps {
  onBack: () => void;
}

export default function LODataScreen({ onBack }: LODataScreenProps) {
  const [loData, setLOData] = useState<LoItem[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const debouncedSearch = useDebouncedValue(searchQuery);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(20);
  const [lastPage, setLastPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [showEditForm, setShowEditForm] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [showAddConfirmDialog, setShowAddConfirmDialog] = useState(false);
  const [showEditConfirmDialog, setShowEditConfirmDialog] = useState(false);
  const [showAddSuccessDialog, setShowAddSuccessDialog] = useState(false);
  const [showEditSuccessDialog, setShowEditSuccessDialog] = useState(false);
  const [selectedLO, setSelectedLO] = useState<LoItem | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const isFormOpen = showAddForm || showEditForm;
  
  // Form state
  const [formData, setFormData] = useState({
    noAnggota: "",
    idTP: "",
    nama: "",
    status: "A",
    tanggalStatus: "",
  });

  // Autocomplete state
  const [noAnggotaSearch, setNoAnggotaSearch] = useState("");
  const [showNoAnggotaDropdown, setShowNoAnggotaDropdown] = useState(false);
  const [anggotaOptions, setAnggotaOptions] = useState<AnggotaDto[]>([]);
  const [loadingAnggota, setLoadingAnggota] = useState(false);

  const pageStartIndex = (currentPage - 1) * itemsPerPage;

  // Reset form
  const resetForm = () => {
    setFormData({
      noAnggota: "",
      idTP: "",
      nama: "",
      status: "A",
      tanggalStatus: "",
    });
    setNoAnggotaSearch("");
    setShowNoAnggotaDropdown(false);
    setError(null);
  };

  // Load LO data from backend (server-side search + pagination)
  useEffect(() => {
    let cancelled = false;
    const fetchLo = async () => {
      try {
        setLoading(true);
        setError(null);
        const result = await getLoList({
          page: currentPage,
          per_page: itemsPerPage,
          search: debouncedSearch.trim() || undefined,
        });
        if (cancelled) return;
        setLOData(result.items);
        setLastPage(result.meta?.last_page ?? 1);
        setTotalItems(result.meta?.total ?? result.items.length);
      } catch (e: unknown) {
        if (cancelled) return;
        const message = formatApiErrorMessage(e);
        setError(message);
        toast.error(message);
        setLOData([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void fetchLo();
    return () => {
      cancelled = true;
    };
  }, [currentPage, itemsPerPage, debouncedSearch]);

  useEffect(() => {
    if (!isFormOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isFormOpen]);

  const refreshLo = async (targetPage = currentPage) => {
    try {
      setLoading(true);
      setError(null);
      const result = await getLoList({
        page: targetPage,
        per_page: itemsPerPage,
        search: debouncedSearch.trim() || undefined,
      });
      setLOData(result.items);
      setLastPage(result.meta?.last_page ?? 1);
      setTotalItems(result.meta?.total ?? result.items.length);
      setCurrentPage(targetPage);
    } catch (e: unknown) {
      const message = formatApiErrorMessage(e);
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  // Handle add LO
  const handleAddLO = async () => {
    try {
      setSaving(true);
      await createLo({
        noAnggota: formData.noAnggota,
        idTP: formData.idTP,
        nama: formData.nama,
        status: formData.status,
        tanggalStatus: formData.tanggalStatus,
      });
      setError(null);
      setShowAddConfirmDialog(false);
      setShowAddSuccessDialog(true);
      await refreshLo();
    } catch (e: any) {
      console.error("Failed to create LO", e);
      setError(formatApiErrorMessage(e));
      setShowAddConfirmDialog(false);
    } finally {
      setSaving(false);
    }
  };

  // Handle edit LO
  const handleEditLO = async () => {
    if (!selectedLO) return;

    try {
      setSaving(true);
      await updateLo(selectedLO.idLO, {
        noAnggota: formData.noAnggota,
        idTP: formData.idTP,
        nama: formData.nama,
        status: formData.status,
        tanggalStatus: formData.tanggalStatus,
      });
      setError(null);
      setShowEditConfirmDialog(false);
      setShowEditSuccessDialog(true);
      await refreshLo();
    } catch (e: any) {
      console.error("Failed to update LO", e);
      setError(formatApiErrorMessage(e));
      setShowEditConfirmDialog(false);
    } finally {
      setSaving(false);
    }
  };

  // Handle delete LO
  const handleDeleteLO = async () => {
    if (!selectedLO) return;

    try {
      setSaving(true);
      await deleteLo(selectedLO.idLO);
      setError(null);
      setShowDeleteDialog(false);
      setSelectedLO(null);
      await refreshLo();
    } catch (e: any) {
      console.error("Failed to delete LO", e);
      setError(formatApiErrorMessage(e));
      setShowDeleteDialog(false);
    } finally {
      setSaving(false);
    }
  };

  // Close success dialogs
  const handleCloseAddSuccess = () => {
    setShowAddSuccessDialog(false);
    setShowAddForm(false);
    resetForm();
  };

  const handleCloseEditSuccess = () => {
    setShowEditSuccessDialog(false);
    setShowEditForm(false);
    resetForm();
    setSelectedLO(null);
  };

  // Open edit form
  const openEditForm = (lo: LoItem) => {
    setError(null);
    setSelectedLO(lo);
    setFormData({
      noAnggota: lo.noAnggota,
      idTP: lo.idTP,
      nama: lo.nama,
      status: normalizeStatus(lo.status || ""),
      tanggalStatus: lo.tanggalStatus || "",
    });
    setNoAnggotaSearch(lo.noAnggota);
    setShowEditForm(true);
  };

  // Open delete dialog
  const openDeleteDialog = (lo: LoItem) => {
    setSelectedLO(lo);
    setShowDeleteDialog(true);
  };

  // Handle No Anggota autocomplete selection (sama Data AO: nama dari anggota terpilih)
  const handleNoAnggotaSelect = (noAnggota: string, nama: string) => {
    setFormData({ ...formData, noAnggota, nama });
    setNoAnggotaSearch(noAnggota);
    setShowNoAnggotaDropdown(false);
  };

  // Load anggota for autocomplete
  const loadAnggotaOptions = async (keyword: string) => {
    try {
      setLoadingAnggota(true);
      const result = await getAnggotaList({
        per_page: 10,
        search: keyword,
      });
      setAnggotaOptions(result.data);
    } catch (e) {
      console.error("Failed to load anggota for autocomplete", e);
    } finally {
      setLoadingAnggota(false);
    }
  };

  const handleExportPDF = async () => {
    if (totalItems === 0 && loData.length === 0) {
      toast.error("Tidak ada data untuk diexport");
      return;
    }
    setIsExporting(true);
    try {
      const { blob, filename } = await exportLoPdf({
        search: debouncedSearch.trim() || undefined,
      });
      await saveBackendExportBlob(blob, filename, "application/pdf");
    } catch (error: any) {
      toast.error(error?.message || "Gagal export PDF Data LO.");
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportExcel = async () => {
    if (totalItems === 0 && loData.length === 0) {
      toast.error("Tidak ada data untuk diexport");
      return;
    }
    setIsExporting(true);
    try {
      const { blob, filename } = await exportLoExcel({
        search: debouncedSearch.trim() || undefined,
      });
      await saveBackendExportBlob(
        blob,
        filename,
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
      );
    } catch (error: any) {
      toast.error(error?.message || "Gagal export Excel Data LO.");
    } finally {
      setIsExporting(false);
    }
  };

  // Render form (for both add and edit)
  const renderForm = (isEdit: boolean) => (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[70] px-4">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-[92%] max-h-[85vh] overflow-hidden flex flex-col">
        {/* Form Header - Consistent with app style */}
        <div className="app-brand-form-header">
          <h2 className="text-lg font-bold text-[#1e4070]">
            {isEdit ? "Ubah Data LO" : "Tambah Data LO"}
          </h2>
          <button
            onClick={() => {
              isEdit ? setShowEditForm(false) : setShowAddForm(false);
              resetForm();
              setSelectedLO(null);
              setError(null);
            }}
            className="p-1.5 rounded-lg hover:bg-white/20 transition-colors"
          >
            <X size={20} className="text-[#1e4070]" strokeWidth={2.5} />
          </button>
        </div>

        {/* Form Content - Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {error && (
            <p className="text-xs text-red-600 bg-red-50 border border-red-100 rounded-xl px-3 py-2 mb-3">
              {error}
            </p>
          )}
          <div className="space-y-4">
            {/* No Anggota Field with Autocomplete */}
            <div>
              <label className="block text-sm font-semibold text-[#1e4070] mb-2">
                Nomor Anggota
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={noAnggotaSearch}
                  onChange={(e) => {
                    setNoAnggotaSearch(e.target.value);
                    setFormData({ ...formData, noAnggota: e.target.value });
                    setShowNoAnggotaDropdown(true);
                    void loadAnggotaOptions(e.target.value);
                  }}
                  placeholder="Ketik Nomor Anggota"
                  className="w-full px-4 py-2.5 bg-white rounded-xl border border-gray-200 text-sm text-gray-700 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                />
                
                {/* Autocomplete Dropdown */}
                {showNoAnggotaDropdown && (
                  <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-xl shadow-lg max-h-56 overflow-y-auto z-10">
                    {loadingAnggota ? (
                      <div className="px-4 py-2 text-sm text-gray-500">
                        Memuat data anggota...
                      </div>
                    ) : anggotaOptions.length === 0 ? (
                      <div className="px-4 py-2 text-sm text-gray-500">
                        Tidak ada hasil
                      </div>
                    ) : (
                      anggotaOptions.map((item) => (
                        <button
                          key={item.NO_AGT}
                          type="button"
                          onClick={() =>
                            handleNoAnggotaSelect(item.NO_AGT, item.NAMA ?? "")
                          }
                          className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-amber-50 transition-colors"
                        >
                          {item.NO_AGT} – {item.NAMA}
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* ID TP Field */}
            <div>
              <label className="block text-sm font-semibold text-[#1e4070] mb-2">
                ID TP
              </label>
              <input
                type="text"
                value={formData.idTP}
                onChange={(e) => setFormData({ ...formData, idTP: e.target.value })}
                placeholder="Ketik ID TP"
                className="w-full px-4 py-2.5 bg-white rounded-xl border border-gray-200 text-sm text-gray-700 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
              />
            </div>

            {/* Nama Field - otomatis dari Nomor Anggota (sama Data AO) */}
            <div>
              <label className="block text-sm font-semibold text-[#1e4070] mb-2">
                Nama
              </label>
              <input
                type="text"
                value={formData.nama}
                readOnly
                placeholder="Otomatis terisi dari Nomor Anggota"
                className="w-full px-4 py-2.5 bg-gray-50 rounded-xl border border-gray-200 text-sm text-gray-700 placeholder:text-gray-400 cursor-not-allowed"
              />
            </div>

            <StatusDropdownField
              id="lo-form-status"
              label="Status"
              value={formData.status}
              onChange={(v) => setFormData({ ...formData, status: v })}
              options={[...STATUS_OPTIONS]}
            />

            {/* Tanggal Status Field */}
            <div>
              <AppDatePicker
                label="Tanggal Status"
                value={formData.tanggalStatus || null}
                onChange={(v) =>
                  setFormData((prev) => ({
                    ...prev,
                    tanggalStatus: v ?? "",
                  }))
                }
              />
            </div>
          </div>
        </div>

        {/* Form Footer - Sticky Buttons */}
        <div className="px-5 py-4 border-t border-gray-200 flex-shrink-0 bg-white flex gap-3">
          <Button
            onClick={() => {
              isEdit ? setShowEditForm(false) : setShowAddForm(false);
              resetForm();
              setSelectedLO(null);
              setError(null);
            }}
            className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-700 py-2.5 rounded-xl font-medium"
          >
            Batal
          </Button>
          <Button
            onClick={() => {
              if (isEdit) {
                setShowEditConfirmDialog(true);
              } else {
                setShowAddConfirmDialog(true);
              }
            }}
            disabled={!formData.noAnggota}
            className={`flex-1 py-2.5 rounded-xl font-medium transition-all ${
              formData.noAnggota
                ? "bg-[#1e4070] hover:bg-[#2a5294] text-white shadow-md"
                : "bg-gray-300 text-gray-500 cursor-not-allowed"
            }`}
          >
            {isEdit ? "Ubah" : "Simpan"}
          </Button>
        </div>
      </div>
    </div>
  );

  return (
    <div
      className={`flex-1 bg-gradient-to-b from-gray-50 to-white relative ${
        isFormOpen ? "overflow-y-hidden" : "overflow-y-auto"
      }`}
    >
      {/* Header - Clean, only back button and title */}
      <div className="app-brand-screen-header shadow-md">
        {/* Decorative pattern */}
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
              Data LO
            </h1>
          </div>
        </div>
      </div>

      {/* Action Buttons Area - Compact and clean */}
      <div className="px-4 pt-4 pb-3">
        <div className="flex items-center justify-between gap-2">
          {/* Tambah Button - Compact size */}
          <Button
            onClick={() => {
              setError(null);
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

      {/* Search Bar - Clean */}
      <div className="px-4 pb-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
          <input
            type="text"
            placeholder="Cari data LO"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1e4070]/20 focus:border-[#1e4070] transition-all text-sm"
          />
        </div>
      </div>

      {/* Table Container */}
      <div className="px-4 pb-20">
        <div className="bg-white rounded-2xl shadow-md border border-gray-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gradient-to-r from-amber-50 to-amber-100 border-b border-amber-200">
                <tr>
                  <th className="px-3 py-2 text-left text-xs font-bold text-[#1e4070]">No</th>
                  <th className="px-3 py-2 text-left text-xs font-bold text-[#1e4070]">ID LO</th>
                  <th className="px-3 py-2 text-left text-xs font-bold text-[#1e4070]">Nomor Anggota</th>
                  <th className="px-3 py-2 text-left text-xs font-bold text-[#1e4070]">ID TP</th>
                  <th className="px-3 py-2 text-left text-xs font-bold text-[#1e4070]">Nama</th>
                  <th className="px-3 py-2 text-left text-xs font-bold text-[#1e4070]">Status</th>
                  <th className="px-3 py-2 text-left text-xs font-bold text-[#1e4070]">Tanggal Status</th>
                  <th className="px-3 py-2 text-center text-xs font-bold text-[#1e4070]">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={8} className="px-3 py-8 text-center text-xs text-gray-500">
                      Memuat data LO...
                    </td>
                  </tr>
                ) : error ? (
                  <tr>
                    <td colSpan={8} className="px-3 py-8 text-center text-xs text-red-600">
                      {error}
                    </td>
                  </tr>
                ) : loData.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-3 py-8 text-center text-xs text-gray-500">
                      {debouncedSearch.trim()
                        ? `Tidak ada data yang cocok dengan "${debouncedSearch.trim()}".`
                        : "Tidak ada data yang ditemukan"}
                    </td>
                  </tr>
                ) : (
                  loData.map((lo, index) => (
                    <tr key={lo.id} className="border-b border-gray-100 hover:bg-gray-50">
                      <td className="px-3 py-3 text-xs text-gray-700">
                        {pageStartIndex + index + 1}
                      </td>
                      <td className="px-3 py-3 text-xs text-gray-700">{lo.idLO}</td>
                      <td className="px-3 py-3 text-xs text-gray-700">{lo.noAnggota}</td>
                      <td className="px-3 py-3 text-xs text-gray-700">{lo.idTP}</td>
                      <td className="px-3 py-3 text-xs text-gray-700 font-medium">{lo.nama}</td>
                      <td className="px-3 py-3 text-xs text-gray-700">
                        {getStatusLabel(lo.status || "") || "-"}
                      </td>
                      <td className="px-3 py-3 text-xs text-gray-700">{lo.tanggalStatus || "-"}</td>
                      <td className="px-3 py-3">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => openEditForm(lo)}
                            className="p-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-600 transition-colors"
                            title="Edit"
                          >
                            <Edit size={16} strokeWidth={2} />
                          </button>
                          <button
                            onClick={() => openDeleteDialog(lo)}
                            className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 transition-colors"
                            title="Hapus"
                          >
                            <Trash2 size={16} strokeWidth={2} />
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
                  id="lo-page-size"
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
                  disabled={currentPage === 1}
                  className={`w-7 h-7 rounded-md flex items-center justify-center transition-all ${
                    currentPage === 1
                      ? "bg-[#f5f5f5] text-[#ccc] cursor-not-allowed"
                      : "bg-[#1e4d7b] text-white hover:bg-[#163a5f] active:scale-95"
                  }`}
                >
                  {"<"}
                </button>
                <div className="text-[14px] font-medium">
                  <span className="text-[var(--brand-orange-500)]">
                    {Math.min(currentPage, lastPage)}
                  </span>
                  <span className="text-[#ccc] mx-1">/</span>
                  <span className="text-[#1e4d7b]">{lastPage}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setCurrentPage((p) => Math.min(lastPage, p + 1))}
                  disabled={currentPage >= lastPage}
                  className={`w-7 h-7 rounded-md flex items-center justify-center transition-all ${
                    currentPage >= lastPage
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
      </div>

      {/* Add Form Popup */}
      {showAddForm && renderForm(false)}

      {/* Edit Form Popup */}
      {showEditForm && renderForm(true)}

      <CrudActionDialog
        open={showDeleteDialog}
        onOpenChange={setShowDeleteDialog}
        variant="delete-confirm"
        title="Hapus Data LO"
        description={
          <>
            Apakah Anda yakin ingin menghapus data LO{" "}
            <span className="font-semibold text-[#1e4070]">
              {selectedLO?.nama}
            </span>
            ? Tindakan ini tidak dapat dibatalkan.
          </>
        }
        onConfirm={handleDeleteLO}
        loading={saving}
      />

      <CrudActionDialog
        open={showAddConfirmDialog}
        onOpenChange={setShowAddConfirmDialog}
        variant="create-confirm"
        title="Simpan Data LO"
        description={
          <>
            Apakah Anda yakin ingin menyimpan data LO{" "}
            <span className="font-semibold text-[#1e4070]">
              {formData.nama || formData.noAnggota}
            </span>
            ?
          </>
        }
        onConfirm={handleAddLO}
        loading={saving}
      />

      <CrudActionDialog
        open={showEditConfirmDialog}
        onOpenChange={setShowEditConfirmDialog}
        variant="update-confirm"
        title="Ubah Data LO"
        confirmLabel="Ubah"
        description={
          <>
            Apakah Anda yakin ingin mengubah data LO{" "}
            <span className="font-semibold text-[#1e4070]">
              {formData.nama || formData.noAnggota}
            </span>
            ?
          </>
        }
        onConfirm={handleEditLO}
        loading={saving}
      />

      <CrudActionDialog
        open={showAddSuccessDialog}
        onOpenChange={setShowAddSuccessDialog}
        variant="success"
        title="Berhasil Ditambah"
        description={
          <>
            Data LO{" "}
            <span className="font-semibold text-[#1e4070]">
              {formData.nama || formData.noAnggota}
            </span>{" "}
            berhasil ditambahkan!
          </>
        }
        onConfirm={handleCloseAddSuccess}
      />

      <CrudActionDialog
        open={showEditSuccessDialog}
        onOpenChange={setShowEditSuccessDialog}
        variant="success"
        title="Berhasil Diubah"
        description={
          <>
            Data LO{" "}
            <span className="font-semibold text-[#1e4070]">
              {formData.nama || formData.noAnggota}
            </span>{" "}
            berhasil diubah!
          </>
        }
        onConfirm={handleCloseEditSuccess}
      />
    </div>
  );
}
