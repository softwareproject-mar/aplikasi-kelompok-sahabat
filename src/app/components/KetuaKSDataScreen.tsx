import { useEffect, useState } from "react";
import { ArrowLeft, Search, Plus, FileText, FileSpreadsheet, X, Edit, Trash2 } from "lucide-react";
import { Button } from "./ui/button";
import { AppDatePicker } from "./ui/AppDatePicker";
import { StatusDropdownField } from "./ui/StatusDropdownField";
import { ItemsPerPageDropdown } from "./ui/ItemsPerPageDropdown";
import {
  getKetuaKsList,
  KetuaKsItem,
  createKetuaKs,
  updateKetuaKs,
  deleteKetuaKs,
  exportKetuaKsExcel,
  exportKetuaKsPdf,
} from "../../services/ketuaKsService";
import { getAnggotaList, AnggotaDto } from "../../services/anggotaService";
import { formatApiErrorMessage } from "../../lib/apiResource";
import { saveBackendExportBlob } from "../../services/exportService";
import { toast } from "sonner";
import { CrudActionDialog } from "./shared/CrudActionDialog";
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

interface KetuaKSDataScreenProps {
  onBack: () => void;
}

export function KetuaKSDataScreen({ onBack }: KetuaKSDataScreenProps) {
  const [items, setItems] = useState<KetuaKsItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(20);
  const [lastPage, setLastPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search);
  const [showAddForm, setShowAddForm] = useState(false);
  const [showEditForm, setShowEditForm] = useState(false);
  const [selectedItem, setSelectedItem] = useState<KetuaKsItem | null>(null);
  const [saving, setSaving] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    noAnggota: "",
    nama: "",
    status: "A",
    tanggalStatus: "",
    noSk: "",
  });
  const [anggotaSearch, setAnggotaSearch] = useState("");
  const [anggotaOptions, setAnggotaOptions] = useState<AnggotaDto[]>([]);
  const [showAnggotaDropdown, setShowAnggotaDropdown] = useState(false);
  const [isLoadingAnggota, setIsLoadingAnggota] = useState(false);
  const [anggotaError, setAnggotaError] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [showAddConfirmDialog, setShowAddConfirmDialog] = useState(false);
  const [showEditConfirmDialog, setShowEditConfirmDialog] = useState(false);
  const [showDeleteConfirmDialog, setShowDeleteConfirmDialog] = useState(false);
  const [showAddSuccessDialog, setShowAddSuccessDialog] = useState(false);
  const [showEditSuccessDialog, setShowEditSuccessDialog] = useState(false);
  const [showDeleteSuccessDialog, setShowDeleteSuccessDialog] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<KetuaKsItem | null>(null);
  const isFormOpen = showAddForm || showEditForm;

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        setLoading(true);
        setError(null);

        const res = await getKetuaKsList({
          page,
          per_page: itemsPerPage,
          search: debouncedSearch.trim() || undefined,
        });

        if (cancelled) return;

        setItems(res.items);
        setLastPage(res.meta?.last_page ?? 1);
        setTotalItems(res.meta?.total ?? res.items.length);
      } catch (e: any) {
        if (!cancelled) {
          setError(
            e?.body?.message ||
              "Gagal memuat data Ketua KS. Silakan coba lagi."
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
  }, [page, debouncedSearch, itemsPerPage]);

  // Cari anggota untuk autocomplete No Anggota (modal tambah Ketua KS)
  useEffect(() => {
    let cancelled = false;
    const searchText = anggotaSearch.trim();
    if (searchText.length < 3) {
      setAnggotaOptions([]);
      setShowAnggotaDropdown(false);
      return;
    }

    const timeout = setTimeout(async () => {
      try {
        setIsLoadingAnggota(true);
        setAnggotaError(null);
        const res = await getAnggotaList({
          page: 1,
          per_page: 20,
          search: searchText,
        });
        if (cancelled) return;
        setAnggotaOptions(res.data || []);
      } catch (e: any) {
        if (!cancelled) {
          setAnggotaError(
            e?.body?.message || "Gagal memuat data anggota untuk autocomplete."
          );
          setAnggotaOptions([]);
          setShowAnggotaDropdown(false);
        }
      } finally {
        if (!cancelled) {
          setIsLoadingAnggota(false);
        }
      }
    }, 300);

    return () => {
      cancelled = true;
      clearTimeout(timeout);
    };
  }, [anggotaSearch]);

  useEffect(() => {
    if (!isFormOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isFormOpen]);

  const refreshKetuaList = async (targetPage = 1) => {
    const res = await getKetuaKsList({
      page: targetPage,
      per_page: itemsPerPage,
      search: debouncedSearch.trim() || undefined,
    });
    setItems(res.items);
    setLastPage(res.meta?.last_page ?? 1);
    setTotalItems(res.meta?.total ?? res.items.length);
  };

  const resetKetuaForm = () => {
    setFormData({
      noAnggota: "",
      nama: "",
      status: "A",
      tanggalStatus: "",
      noSk: "",
    });
    setAnggotaSearch("");
    setAddError(null);
  };

  const handleAddKetua = async () => {
    if (!formData.noAnggota.trim()) {
      setAddError("Nomor Anggota wajib diisi.");
      setShowAddConfirmDialog(false);
      return;
    }
    try {
      setSaving(true);
      setAddError(null);
      await createKetuaKs({
        noAnggota: formData.noAnggota.trim(),
        nama: formData.nama || undefined,
        status: formData.status || undefined,
        tanggalStatus: formData.tanggalStatus || undefined,
        noSk: formData.noSk ? Number(formData.noSk) : undefined,
      });
      setShowAddConfirmDialog(false);
      setShowAddSuccessDialog(true);
      setPage(1);
      await refreshKetuaList(1);
    } catch (e: any) {
      setAddError(formatApiErrorMessage(e));
      setShowAddConfirmDialog(false);
    } finally {
      setSaving(false);
    }
  };

  const handleEditKetua = async () => {
    if (!selectedItem) return;
    try {
      setSaving(true);
      setAddError(null);
      await updateKetuaKs(selectedItem.idKetua, {
        noAnggota: formData.noAnggota.trim(),
        nama: formData.nama || undefined,
        status: formData.status || undefined,
        tanggalStatus: formData.tanggalStatus || undefined,
        noSk: formData.noSk ? Number(formData.noSk) : undefined,
      });
      setShowEditConfirmDialog(false);
      setShowEditSuccessDialog(true);
      setPage(1);
      await refreshKetuaList(1);
    } catch (e: any) {
      setAddError(formatApiErrorMessage(e));
      setShowEditConfirmDialog(false);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteKetua = async () => {
    if (!itemToDelete) return;
    try {
      setSaving(true);
      await deleteKetuaKs(itemToDelete.idKetua);
      setShowDeleteConfirmDialog(false);
      setShowDeleteSuccessDialog(true);
      await refreshKetuaList(page);
    } catch (e: any) {
      setError(formatApiErrorMessage(e));
      setShowDeleteConfirmDialog(false);
    } finally {
      setSaving(false);
    }
  };

  const handleCloseAddSuccess = () => {
    setShowAddSuccessDialog(false);
    resetKetuaForm();
    setShowAddForm(false);
  };

  const handleCloseEditSuccess = () => {
    setShowEditSuccessDialog(false);
    resetKetuaForm();
    setShowEditForm(false);
    setSelectedItem(null);
  };

  const handleCloseDeleteSuccess = () => {
    setShowDeleteSuccessDialog(false);
    setItemToDelete(null);
  };

  return (
    <div
      className={`flex-1 bg-gradient-to-b from-gray-50 to-white relative ${
        isFormOpen ? "overflow-y-hidden" : "overflow-y-auto"
      }`}
    >
      <div className="app-brand-screen-header shadow-md">
        <div className="absolute top-0 right-0 w-32 h-32 rounded-full opacity-20 -translate-y-16 translate-x-16" style={{ backgroundColor: "var(--brand-orange-300)" }}></div>
        <div className="absolute bottom-0 left-0 w-24 h-24 rounded-full opacity-10 translate-y-12 -translate-x-12" style={{ backgroundColor: "var(--brand-orange-600)" }}></div>

        <div className="px-4 relative z-10 w-full">
          <div className="flex items-center justify-center h-14">
            <button
              onClick={onBack}
              className="absolute left-4 w-10 h-10 flex items-center justify-center transition-colors active:scale-95"
            >
              <ArrowLeft
                size={24}
                className="text-[#1e4070]"
                strokeWidth={2.5}
              />
            </button>

            <h1 className="text-2xl font-bold text-[#1e4070] text-center">
              Ketua KS
            </h1>
          </div>
        </div>
      </div>

      <div className="px-4 pt-4 pb-3">
        <div className="flex items-center justify-between gap-2 mb-3">
          {/* Tombol Tambah */}
          <Button
            onClick={() => {
              setFormData({
                noAnggota: "",
                nama: "",
                status: "A",
                tanggalStatus: "",
                noSk: "",
              });
              setAddError(null);
              setShowAddForm(true);
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 h-9 bg-[#1e4070] hover:bg-[#2a5294] text-white rounded-xl text-sm transition-all active:scale-95"
          >
            <Plus size={16} strokeWidth={2.5} />
            <span className="font-medium">Tambah</span>
          </Button>

          {/* Tombol Export PDF & Excel */}
          <div className="flex items-center gap-2">
            <button
              onClick={async () => {
                if (items.length === 0) {
                  toast.error("Tidak ada data untuk diexport");
                  return;
                }
                setIsExporting(true);
                try {
                  const { blob, filename } = await exportKetuaKsPdf({
                    search: debouncedSearch.trim() || undefined,
                  });
                  await saveBackendExportBlob(blob, filename, "application/pdf");
                } catch (error: any) {
                  toast.error(error?.message || "Gagal export PDF Ketua KS.");
                } finally {
                  setIsExporting(false);
                }
              }}
              disabled={isExporting}
              className="w-9 h-9 flex items-center justify-center bg-red-500 hover:bg-red-600 text-white rounded-xl transition-all active:scale-95 disabled:opacity-60 disabled:cursor-not-allowed"
              title="Export PDF"
            >
              <FileText size={16} strokeWidth={2.5} />
            </button>
            <button
              onClick={async () => {
                if (items.length === 0) {
                  toast.error("Tidak ada data untuk diexport");
                  return;
                }
                setIsExporting(true);
                try {
                  const { blob, filename } = await exportKetuaKsExcel({
                    search: debouncedSearch.trim() || undefined,
                  });
                  await saveBackendExportBlob(
                    blob,
                    filename,
                    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                  );
                } catch (error: any) {
                  toast.error(error?.message || "Gagal export Excel Ketua KS.");
                } finally {
                  setIsExporting(false);
                }
              }}
              disabled={isExporting}
              className="w-9 h-9 flex items-center justify-center bg-green-600 hover:bg-green-700 text-white rounded-xl transition-all active:scale-95 disabled:opacity-60 disabled:cursor-not-allowed"
              title="Export Excel"
            >
              <FileSpreadsheet size={16} strokeWidth={2.5} />
            </button>
          </div>
        </div>

        {/* Search bar */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
          <input
            type="text"
            placeholder="Cari ketua KS"
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
              setPage(1);
            }}
            className="w-full pl-10 pr-4 py-2.5 bg-white rounded-xl border border-gray-200 text-sm text-gray-700 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500 shadow-sm"
          />
        </div>
      </div>

      {error && !loading && items.length > 0 && (
        <div className="px-4 pb-2">
          <p className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-xl px-3 py-2">
            {error}
          </p>
        </div>
      )}

      {/* Modal Tambah / Ubah */}
      {(showAddForm || showEditForm) && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[70] px-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-[92%] max-h-[85vh] overflow-hidden flex flex-col">
            <div className="app-brand-form-header">
              <h2 className="text-lg font-bold text-[#1e4070]">
                {showEditForm ? "Ubah Ketua KS" : "Tambah Ketua KS"}
              </h2>
              <button
                onClick={() => {
                  setShowAddForm(false);
                  setShowEditForm(false);
                  setSelectedItem(null);
                }}
                className="p-1.5 rounded-lg hover:bg-white/20 transition-colors"
              >
                <X size={20} className="text-[#1e4070]" strokeWidth={2.5} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
              {addError && (
                <p className="text-xs text-red-600 bg-red-50 border border-red-100 rounded-xl px-3 py-2">
                  {addError}
                </p>
              )}

              <div>
                <label className="block text-sm font-semibold text-[#1e4070] mb-2">
                  Nomor Anggota
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={anggotaSearch}
                    onChange={(e) => {
                      const v = e.target.value;
                      setAnggotaSearch(v);
                      setShowAnggotaDropdown(v.trim().length >= 3);
                    }}
                    className="w-full px-4 py-2.5 bg-white rounded-xl border border-gray-200 text-sm text-gray-700 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                    placeholder="Ketik minimal 3 karakter Nomor Anggota / Nama"
                  />
                  {showAnggotaDropdown && (
                    <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-xl shadow-lg max-h-48 overflow-y-auto z-20">
                      {isLoadingAnggota && (
                        <div className="px-4 py-2 text-xs text-gray-500">
                          Memuat...
                        </div>
                      )}
                      {anggotaError && !isLoadingAnggota && (
                        <div className="px-4 py-2 text-xs text-red-600">
                          {anggotaError}
                        </div>
                      )}
                      {!isLoadingAnggota &&
                        !anggotaError &&
                        anggotaOptions.map((agt) => (
                          <button
                            key={agt.NO_AGT}
                            type="button"
                            onClick={() => {
                              setFormData((prev) => ({
                                ...prev,
                                noAnggota: agt.NO_AGT,
                                nama: prev.nama || agt.NAMA,
                              }));
                              setAnggotaSearch(`${agt.NO_AGT} – ${agt.NAMA}`);
                              setShowAnggotaDropdown(false);
                            }}
                            className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-amber-50 transition-colors"
                          >
                            {agt.NO_AGT} – {agt.NAMA}
                          </button>
                        ))}
                      {!isLoadingAnggota &&
                        !anggotaError &&
                        anggotaOptions.length === 0 && (
                          <div className="px-4 py-2 text-xs text-gray-500">
                            Tidak ada hasil.
                          </div>
                        )}
                    </div>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#1e4070] mb-2">
                  Nama Ketua (opsional)
                </label>
                <input
                  type="text"
                  value={formData.nama}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      nama: e.target.value,
                    }))
                  }
                  className="w-full px-4 py-2.5 bg-white rounded-xl border border-gray-200 text-sm text-gray-700 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                  placeholder="Masukkan nama ketua"
                />
              </div>

              <StatusDropdownField
                id="ketua-ks-form-status"
                label="Status (opsional)"
                value={formData.status}
                onChange={(v) =>
                  setFormData((prev) => ({ ...prev, status: v }))
                }
                options={[...STATUS_OPTIONS]}
              />

              <div>
                <AppDatePicker
                  label="Tanggal Status (opsional)"
                  value={formData.tanggalStatus || null}
                  onChange={(v) =>
                    setFormData((prev) => ({
                      ...prev,
                      tanggalStatus: v ?? "",
                    }))
                  }
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#1e4070] mb-2">
                  Nomor SK (opsional)
                </label>
                <input
                  type="number"
                  min={0}
                  value={formData.noSk}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      noSk: e.target.value,
                    }))
                  }
                  className="w-full px-4 py-2.5 bg-white rounded-xl border border-gray-200 text-sm text-gray-700 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                  placeholder="Masukkan Nomor SK jika ada"
                />
              </div>
            </div>

            <div className="px-5 py-4 border-t border-gray-200 flex-shrink-0 bg-white flex gap-3">
              <Button
                onClick={() => {
                  setShowAddForm(false);
                  setShowEditForm(false);
                  setSelectedItem(null);
                }}
                className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-700 py-2.5 rounded-xl font-medium"
                disabled={saving}
              >
                Batal
              </Button>
              <Button
                onClick={() => {
                  if (!formData.noAnggota.trim()) {
                    setAddError("Nomor Anggota wajib diisi.");
                    return;
                  }
                  if (showEditForm) {
                    setShowEditConfirmDialog(true);
                  } else {
                    setShowAddConfirmDialog(true);
                  }
                }}
                disabled={saving || !formData.noAnggota.trim()}
                className={`flex-1 py-2.5 rounded-xl font-medium transition-all ${
                  formData.noAnggota.trim()
                    ? "bg-[#1e4070] hover:bg-[#2a5294] text-white shadow-md"
                    : "bg-gray-300 text-gray-500 cursor-not-allowed"
                }`}
              >
                {showEditForm ? "Ubah" : "Simpan"}
              </Button>
            </div>
          </div>
        </div>
      )}

      <div className="px-4 pb-6">
        <div className="bg-white rounded-2xl shadow-md border border-gray-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gradient-to-r from-amber-50 to-amber-100 border-b border-amber-200">
                <tr>
                  <th className="px-3 py-2 text-left text-xs font-bold text-[#1e4070]">
                    No
                  </th>
                  <th className="px-3 py-2 text-left text-xs font-bold text-[#1e4070]">
                    ID Ketua
                  </th>
                  <th className="px-3 py-2 text-left text-xs font-bold text-[#1e4070]">
                    Nomor Anggota
                  </th>
                  <th className="px-3 py-2 text-left text-xs font-bold text-[#1e4070]">
                    Nama
                  </th>
                  <th className="px-3 py-2 text-left text-xs font-bold text-[#1e4070]">
                    Status
                  </th>
                  <th className="px-3 py-2 text-left text-xs font-bold text-[#1e4070]">
                    Tanggal Status
                  </th>
                  <th className="px-3 py-2 text-left text-xs font-bold text-[#1e4070]">
                    Nomor SK
                  </th>
                  <th className="px-3 py-2 text-center text-xs font-bold text-[#1e4070]">
                    Aksi
                  </th>
                </tr>
              </thead>
              <tbody>
                {items.map((item, index) => (
                  <tr
                    key={item.id}
                    className="border-b border-gray-100 hover:bg-gray-50"
                  >
                    <td className="px-3 py-3 text-xs text-gray-700">
                      {(page - 1) * itemsPerPage + index + 1}
                    </td>
                    <td className="px-3 py-3 text-xs text-gray-700">
                      {item.idKetua}
                    </td>
                    <td className="px-3 py-3 text-xs text-gray-700">
                      {item.noAnggota}
                    </td>
                    <td className="px-3 py-3 text-xs text-gray-700">
                      {item.nama}
                    </td>
                    <td className="px-3 py-3 text-xs text-gray-700">
                      {getStatusLabel(item.status || "") || "-"}
                    </td>
                    <td className="px-3 py-3 text-xs text-gray-700">
                      {item.tanggalStatus}
                    </td>
                    <td className="px-3 py-3 text-xs text-gray-700">
                      {item.noSk}
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => {
                            setSelectedItem(item);
                            setFormData({
                              noAnggota: item.noAnggota || "",
                              nama: item.nama || "",
                              status: normalizeStatus(item.status || ""),
                              tanggalStatus: item.tanggalStatus || "",
                              noSk: item.noSk || "",
                            });
                            setAnggotaSearch(
                              item.nama
                                ? `${item.noAnggota} – ${item.nama}`
                                : item.noAnggota
                            );
                            setAddError(null);
                            setShowEditForm(true);
                          }}
                          className="p-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-600 transition-colors active:scale-95"
                          title="Ubah"
                        >
                          <Edit size={14} strokeWidth={2.2} />
                        </button>
                        <button
                          onClick={() => {
                            setItemToDelete(item);
                            setShowDeleteConfirmDialog(true);
                          }}
                          className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 transition-colors active:scale-95"
                          title="Hapus"
                        >
                          <Trash2 size={14} strokeWidth={2.2} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {items.length === 0 && (
            <div className="py-12 text-center">
              <p className="text-sm text-gray-500">
                {loading
                  ? "Memuat data Ketua KS..."
                  : error || "Tidak ada data Ketua KS ditemukan"}
              </p>
            </div>
          )}
        </div>

        <div className="mt-4">
          <div className="flex items-center justify-center px-4 py-3 border border-gray-100 rounded-xl bg-white">
            <div className="flex flex-col items-center gap-2.5">
              <div className="flex items-center gap-1.5">
                <ItemsPerPageDropdown
                  id="ketua-ks-page-size"
                  value={itemsPerPage}
                  onChange={(n) => {
                    setItemsPerPage(n);
                    setPage(1);
                  }}
                />
                <span className="text-[11px] text-[#999]">/ halaman</span>
              </div>
              <div className="flex items-center gap-3">
                <button
                  disabled={page === 1 || loading}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className={`w-7 h-7 rounded-md flex items-center justify-center transition-all ${
                    page === 1 || loading
                      ? "bg-[#f5f5f5] text-[#ccc] cursor-not-allowed"
                      : "bg-[#1e4d7b] text-white hover:bg-[#163a5f] active:scale-95"
                  }`}
                >
                  {"<"}
                </button>
                <div className="text-[14px] font-medium">
                  <span className="text-[var(--brand-orange-500)]">{Math.min(page, lastPage)}</span>
                  <span className="text-[#ccc] mx-1">/</span>
                  <span className="text-[#1e4d7b]">{lastPage}</span>
                </div>
                <button
                  disabled={page >= lastPage || loading}
                  onClick={() => setPage((p) => Math.min(lastPage, p + 1))}
                  className={`w-7 h-7 rounded-md flex items-center justify-center transition-all ${
                    page >= lastPage || loading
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

      <CrudActionDialog
        open={showAddConfirmDialog}
        onOpenChange={setShowAddConfirmDialog}
        variant="create-confirm"
        title="Simpan Data Ketua"
        description={
          <>
            Apakah Anda yakin ingin menyimpan data ketua untuk nomor anggota{" "}
            <span className="font-semibold text-[#1e4070]">
              {formData.noAnggota}
            </span>
            ?
          </>
        }
        onConfirm={handleAddKetua}
        loading={saving}
      />

      <CrudActionDialog
        open={showEditConfirmDialog}
        onOpenChange={setShowEditConfirmDialog}
        variant="update-confirm"
        title="Ubah Data Ketua"
        confirmLabel="Ubah"
        description={
          <>
            Apakah Anda yakin ingin mengubah data ketua{" "}
            <span className="font-semibold text-[#1e4070]">
              {selectedItem?.idKetua}
            </span>
            ?
          </>
        }
        onConfirm={handleEditKetua}
        loading={saving}
      />

      <CrudActionDialog
        open={showDeleteConfirmDialog}
        onOpenChange={setShowDeleteConfirmDialog}
        variant="delete-confirm"
        title="Hapus Data Ketua"
        description={
          <>
            Apakah Anda yakin ingin menghapus data ketua{" "}
            <span className="font-semibold text-[#1e4070]">
              {itemToDelete?.idKetua}
            </span>
            ? Tindakan ini tidak dapat dibatalkan.
          </>
        }
        onConfirm={handleDeleteKetua}
        loading={saving}
      />

      <CrudActionDialog
        open={showAddSuccessDialog}
        onOpenChange={setShowAddSuccessDialog}
        variant="success"
        title="Berhasil Ditambah"
        description={
          <>
            Data ketua untuk{" "}
            <span className="font-semibold text-[#1e4070]">
              {formData.noAnggota}
            </span>{" "}
            berhasil ditambahkan.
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
            Data ketua{" "}
            <span className="font-semibold text-[#1e4070]">
              {selectedItem?.idKetua}
            </span>{" "}
            berhasil diubah.
          </>
        }
        onConfirm={handleCloseEditSuccess}
      />

      <CrudActionDialog
        open={showDeleteSuccessDialog}
        onOpenChange={setShowDeleteSuccessDialog}
        variant="success"
        title="Berhasil Dihapus"
        description={
          <>
            Data ketua{" "}
            <span className="font-semibold text-[#1e4070]">
              {itemToDelete?.idKetua}
            </span>{" "}
            berhasil dihapus.
          </>
        }
        onConfirm={handleCloseDeleteSuccess}
      />
    </div>
  );
}

