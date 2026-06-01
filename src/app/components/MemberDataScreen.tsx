import { useEffect, useState } from "react";
import { 
  ArrowLeft, 
  Search, 
  Plus, 
  FileText, 
  FileSpreadsheet, 
  Edit, 
  Trash2,
  Calendar,
  X,
} from "lucide-react";
import { CrudActionDialog } from "./shared/CrudActionDialog";
import { Button } from "./ui/button";
import { AppDatePicker } from "./ui/AppDatePicker";
import { ItemsPerPageDropdown } from "./ui/ItemsPerPageDropdown";
import * as anggotaService from "../../services/anggotaService";
import { fetchAnggotaOptionsForDataForms } from "../../services/kelompokAnggotaSearch";
import { getKelSahList, KelSahItem } from "../../services/kelSahService";
import { useAuth } from "../../state/authStore";
import { saveBackendExportBlob } from "../../services/exportService";
import { toast } from "sonner";

interface Member {
  id: string;
  noAnggota: string;
  nama: string;
  idKetua: string;
  idKSAsal?: string;
  tanggalMTS?: string;
  tahunAktif?: string;
  tanggalJA?: string;
}

interface MemberDataScreenProps {
  onBack: () => void;
}

export function MemberDataScreen({ onBack }: MemberDataScreenProps) {
  const { user } = useAuth();
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(20);
  const [lastPage, setLastPage] = useState(1);
  const [refreshKey, setRefreshKey] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [showAddForm, setShowAddForm] = useState(false);
  const [showEditForm, setShowEditForm] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [showAddConfirmDialog, setShowAddConfirmDialog] = useState(false);
  const [showEditConfirmDialog, setShowEditConfirmDialog] = useState(false);
  const [showAddSuccessDialog, setShowAddSuccessDialog] = useState(false);
  const [showEditSuccessDialog, setShowEditSuccessDialog] = useState(false);
  const [showDeleteSuccessDialog, setShowDeleteSuccessDialog] = useState(false);
  const [selectedMember, setSelectedMember] = useState<Member | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  
  // Form states
  const [formData, setFormData] = useState({
    noAnggota: "",
    nama: "",
    idKS: "",
    idKSAsal: "",
    tanggalMTS: "",
    tahunAktif: "",
    tanggalJA: "",
  });

  // Autocomplete states
  const [showNoAnggotaDropdown, setShowNoAnggotaDropdown] = useState(false);
  const [showIDKSDropdown, setShowIDKSDropdown] = useState(false);
  const [showIDKSAsalDropdown, setShowIDKSAsalDropdown] = useState(false);
  const [noAnggotaSearch, setNoAnggotaSearch] = useState("");
  const [idKSSearch, setIDKSSearch] = useState("");
  const [idKSAsalSearch, setIDKSAsalSearch] = useState("");
  // Firebird autocomplete for Nomor Anggota (min 3 karakter)
  const [noAnggotaOptions, setNoAnggotaOptions] = useState<{ noAnggota: string; nama: string }[]>([]);
  const [noAnggotaOptionsLoading, setNoAnggotaOptionsLoading] = useState(false);
  const [idKSOptions, setIdKSOptions] = useState<KelSahItem[]>([]);
  const [idKSLoading, setIdKSLoading] = useState(false);
  const [idKSError, setIdKSError] = useState<string | null>(null);
  const [idKSAsalOptions, setIdKSAsalOptions] = useState<KelSahItem[]>([]);
  const [idKSAsalLoading, setIdKSAsalLoading] = useState(false);
  const [idKSAsalError, setIdKSAsalError] = useState<string | null>(null);

  // Nomor Anggota (tambah): role user = anggota sekelompok (sama seperti modul data); lainnya = Firebird search.
  useEffect(() => {
    const q = noAnggotaSearch.trim();
    if (q.length < 3) {
      setNoAnggotaOptions([]);
      return;
    }
    let cancelled = false;
    const load = async () => {
      setNoAnggotaOptionsLoading(true);
      try {
        if (user?.role === "user") {
          const options = await fetchAnggotaOptionsForDataForms({
            search: q,
            userRole: user.role,
          });
          if (cancelled) return;
          setNoAnggotaOptions(
            options.map((item) => ({
              noAnggota: String(item.NO_AGT ?? ""),
              nama: String(item.NAMA ?? ""),
            }))
          );
        } else {
          const res = await anggotaService.searchFirebird({ search: q });
          if (cancelled) return;
          const list = Array.isArray(res?.data) ? res.data : [];
          setNoAnggotaOptions(
            list.map((item: { NO_AGT?: string; NAMA?: string }) => ({
              noAnggota: String(item.NO_AGT ?? ""),
              nama: String(item.NAMA ?? ""),
            }))
          );
        }
      } catch (_e) {
        if (!cancelled) setNoAnggotaOptions([]);
      } finally {
        if (!cancelled) setNoAnggotaOptionsLoading(false);
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [noAnggotaSearch, user?.role]);

  useEffect(() => {
    let cancelled = false;
    const timeout = setTimeout(() => {
      const load = async () => {
        try {
          setLoading(true);
          setError(null);
          const res = await anggotaService.getAnggotaList({
            page: currentPage,
            per_page: itemsPerPage,
            search: searchQuery.trim() || undefined,
          });
          if (cancelled) return;

          setLastPage(res.meta?.last_page ?? 1);

          const mapped: Member[] = (res.data || []).map((row) => {
            const r = row as anggotaService.AnggotaDto;
            return {
              id: String(r.NO_AGT),
              noAnggota: String(r.NO_AGT),
              nama: String(r.NAMA ?? ""),
              idKetua: String(r.ID_KS ?? ""),
              idKSAsal: String(r.ID_KS_ASL ?? ""),
              tanggalMTS: String(r.TGL_MTS ?? ""),
              tahunAktif: String(r.TGL_AKTIF ?? ""),
              tanggalJA: String(r.TGL_JA ?? ""),
            };
          });

          setMembers(mapped);
        } catch (e: any) {
          if (!cancelled) {
            setError(
              e?.body?.message ||
                "Gagal memuat data anggota. Silakan coba lagi."
            );
          }
        } finally {
          if (!cancelled) {
            setLoading(false);
          }
        }
      };

      void load();
    }, 350);

    return () => {
      cancelled = true;
      clearTimeout(timeout);
    };
  }, [currentPage, itemsPerPage, refreshKey, searchQuery]);

  useEffect(() => {
    const q = idKSSearch.trim();
    if (q.length < 3) {
      setIdKSOptions([]);
      setIdKSError(null);
      return;
    }
    let cancelled = false;
    const timeout = setTimeout(async () => {
      setIdKSLoading(true);
      setIdKSError(null);
      try {
        const res = await getKelSahList({ page: 1, per_page: 20, search: q });
        if (cancelled) return;
        setIdKSOptions(res.items ?? []);
      } catch {
        if (!cancelled) {
          setIdKSOptions([]);
          setIdKSError("Gagal memuat data kelompok sahabat.");
        }
      } finally {
        if (!cancelled) setIdKSLoading(false);
      }
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timeout);
    };
  }, [idKSSearch]);

  useEffect(() => {
    const q = idKSAsalSearch.trim();
    if (q.length < 3) {
      setIdKSAsalOptions([]);
      setIdKSAsalError(null);
      return;
    }
    let cancelled = false;
    const timeout = setTimeout(async () => {
      setIdKSAsalLoading(true);
      setIdKSAsalError(null);
      try {
        const res = await getKelSahList({ page: 1, per_page: 20, search: q });
        if (cancelled) return;
        setIdKSAsalOptions(res.items ?? []);
      } catch {
        if (!cancelled) {
          setIdKSAsalOptions([]);
          setIdKSAsalError("Gagal memuat data KS asal.");
        }
      } finally {
        if (!cancelled) setIdKSAsalLoading(false);
      }
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timeout);
    };
  }, [idKSAsalSearch]);

  // Handle add member
  const handleAddMember = async () => {
    try {
      await anggotaService.createAnggota({
        noAnggota: formData.noAnggota,
        nama: formData.nama || undefined,
        idKS: formData.idKS || undefined,
        idKSAsal: formData.idKSAsal || undefined,
        tanggalMTS: formData.tanggalMTS || undefined,
        tanggalAktif: formData.tahunAktif || undefined,
        tanggalJA: formData.tanggalJA || undefined,
      });
      setRefreshKey((v) => v + 1);
      setShowAddConfirmDialog(false);
      setShowAddSuccessDialog(true);
    } catch (e: any) {
      toast.error(e?.body?.message || "Gagal menyimpan data anggota.");
    }
  };

  // Handle close add success dialog
  const handleCloseAddSuccess = () => {
    setShowAddSuccessDialog(false);
    resetForm();
    setShowAddForm(false);
  };

  // Handle edit member
  const handleEditMember = async () => {
    if (selectedMember) {
      try {
        await anggotaService.updateAnggota(selectedMember.noAnggota, {
          nama: formData.nama || undefined,
          idKS: formData.idKS || undefined,
          idKSAsal: formData.idKSAsal || undefined,
          tanggalMTS: formData.tanggalMTS || undefined,
          tanggalAktif: formData.tahunAktif || undefined,
          tanggalJA: formData.tanggalJA || undefined,
        });
        setRefreshKey((v) => v + 1);
        setShowEditConfirmDialog(false);
        setShowEditSuccessDialog(true);
      } catch (e: any) {
        toast.error(e?.body?.message || "Gagal mengubah data anggota.");
      }
    }
  };

  // Handle close edit success dialog
  const handleCloseEditSuccess = () => {
    setShowEditSuccessDialog(false);
    resetForm();
    setShowEditForm(false);
    setSelectedMember(null);
  };

  // Handle delete member
  const handleDeleteMember = async () => {
    if (selectedMember) {
      try {
        await anggotaService.deleteAnggota(selectedMember.noAnggota);
        setRefreshKey((v) => v + 1);
        setShowDeleteDialog(false);
        setShowDeleteSuccessDialog(true);
      } catch (e: any) {
        toast.error(e?.body?.message || "Gagal menghapus data anggota.");
      }
    }
  };

  // Handle close delete success dialog
  const handleCloseDeleteSuccess = () => {
    setShowDeleteSuccessDialog(false);
    setSelectedMember(null);
  };

  // Reset form
  const resetForm = () => {
    setFormData({
      noAnggota: "",
      nama: "",
      idKS: "",
      idKSAsal: "",
      tanggalMTS: "",
      tahunAktif: "",
      tanggalJA: "",
    });
    setNoAnggotaSearch("");
    setIDKSSearch("");
    setIDKSAsalSearch("");
  };

  // Open edit form
  const openEditForm = (member: Member) => {
    setSelectedMember(member);
    setFormData({
      noAnggota: member.noAnggota,
      nama: member.nama,
      idKS: member.idKetua,
      idKSAsal: member.idKSAsal || "",
      tanggalMTS: member.tanggalMTS || "",
      tahunAktif: member.tahunAktif || "",
      tanggalJA: member.tanggalJA || "",
    });
    
    // Set autocomplete search values to show existing data
    setNoAnggotaSearch(`${member.noAnggota} – ${member.nama}`);
    setIDKSSearch(member.idKetua); // tampilan: ID Kelompok (ID_KS)
    setIDKSAsalSearch(member.idKSAsal || "");
    
    setShowEditForm(true);
  };

  // Open delete dialog
  const openDeleteDialog = (member: Member) => {
    setSelectedMember(member);
    setShowDeleteDialog(true);
  };

  const handleExportPDF = async () => {
    setIsExporting(true);
    try {
      const { blob, filename } = await anggotaService.exportAnggotaPdf({
        search: searchQuery.trim() || undefined,
      });
      await saveBackendExportBlob(blob, filename, "application/pdf");
    } catch (e: unknown) {
      const msg =
        e instanceof Error ? e.message : "Gagal export PDF. Coba lagi.";
      toast.error(msg);
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportExcel = async () => {
    setIsExporting(true);
    try {
      const { blob, filename } = await anggotaService.exportAnggotaExcel({
        search: searchQuery.trim() || undefined,
      });
      await saveBackendExportBlob(
        blob,
        filename,
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
      );
    } catch (e: unknown) {
      const msg =
        e instanceof Error ? e.message : "Gagal export Excel. Coba lagi.";
      toast.error(msg);
    } finally {
      setIsExporting(false);
    }
  };

  // Handle No Anggota selection from dropdown
  const handleSelectNoAnggota = (noAnggota: string, nama: string) => {
    setFormData({ ...formData, noAnggota, nama });
    setNoAnggotaSearch(`${noAnggota} – ${nama}`);
    setShowNoAnggotaDropdown(false);
  };

  // Handle ID Kelompok (ID_KS) selection from dropdown
  const handleSelectIDKS = (id: string, nama: string) => {
    setFormData({ ...formData, idKS: id });
    setIDKSSearch(`${id} – ${nama}`);
    setShowIDKSDropdown(false);
  };

  // Handle ID KS Asal selection from dropdown
  const handleSelectIDKSAsal = (id: string, nama: string) => {
    setFormData({ ...formData, idKSAsal: id });
    setIDKSAsalSearch(`${id} – ${nama}`);
    setShowIDKSAsalDropdown(false);
  };

  const isFormOpen = showAddForm || showEditForm;

  return (
    <div
      className={`flex-1 bg-gradient-to-b from-gray-50 to-white relative ${
        isFormOpen ? "overflow-y-hidden" : "overflow-y-auto"
      }`}
    >
      {/* Header - Clean, only back button and title */}
      <div className="app-brand-screen-header shadow-md">
        {/* Decorative pattern */}
        <div className="absolute top-0 right-0 w-32 h-32 rounded-full opacity-20 -translate-y-16 translate-x-16" style={{ backgroundColor: "var(--brand-orange-300)" }}></div>
        <div className="absolute bottom-0 left-0 w-24 h-24 rounded-full opacity-10 translate-y-12 -translate-x-12" style={{ backgroundColor: "var(--brand-orange-600)" }}></div>
        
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
              Data Anggota
            </h1>
          </div>
        </div>
      </div>

      {/* Action Buttons Area - Compact and clean */}
      <div className="px-4 pt-4 pb-3">
        <div className="flex items-center justify-between gap-2">
          {/* Tambah Button - Compact size */}
          <Button
            onClick={() => setShowAddForm(true)}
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

      {/* Search Bar */}
      <div className="px-4 pb-4">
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

      {/* Table */}
      <div className={`px-4 pb-6 ${isFormOpen ? "overflow-hidden" : ""}`}>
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
                  <th className="px-3 py-2 text-center text-xs font-bold text-[#1e4070]">Aksi</th>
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
                    <td className="px-3 py-3">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => openEditForm(member)}
                          className="p-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-600 transition-colors"
                        >
                          <Edit size={14} />
                        </button>
                        <button
                          onClick={() => openDeleteDialog(member)}
                          className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 transition-colors"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {members.length === 0 && (
            <div className="py-12 text-center">
              <p className="text-sm text-gray-500">
                {loading
                  ? "Memuat data anggota..."
                  : error || "Tidak ada data anggota ditemukan"}
              </p>
            </div>
          )}
        </div>
        {lastPage > 1 && (
          <div className="mt-4 flex flex-col items-center gap-2.5">
            <div className="flex items-center gap-1.5">
              <ItemsPerPageDropdown
                id="member-data-page-size"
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
                <Calendar className="hidden" />
                <span className="text-xs">{"<"}</span>
              </button>
              <div className="text-[14px] font-medium">
                <span className="text-[var(--brand-orange-500)]">{currentPage}</span>
                <span className="text-[#ccc] mx-1">/</span>
                <span className="text-[#1e4d7b]">{lastPage}</span>
              </div>
              <button
                onClick={() => setCurrentPage((p) => Math.min(lastPage, p + 1))}
                disabled={currentPage === lastPage || loading}
                className={`w-7 h-7 rounded-md flex items-center justify-center transition-all ${
                  currentPage === lastPage || loading
                    ? "bg-[#f5f5f5] text-[#ccc] cursor-not-allowed"
                    : "bg-[#1e4d7b] text-white hover:bg-[#163a5f] active:scale-95"
                }`}
              >
                <Calendar className="hidden" />
                <span className="text-xs">{">"}</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Add/Edit Form Modal - Revised Layout */}
      {(showAddForm || showEditForm) && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 px-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-[92%] max-h-[85vh] overflow-hidden flex flex-col">
            {/* Form Header - Consistent with app style */}
            <div className="app-brand-form-header">
              <h2 className="text-lg font-bold text-[#1e4070]">
                {showAddForm ? "Tambah Anggota" : "Ubah Anggota"}
              </h2>
              <button
                onClick={() => {
                  setShowAddForm(false);
                  setShowEditForm(false);
                  resetForm();
                }}
                className="p-1.5 rounded-lg hover:bg-white/20 transition-colors"
              >
                <X size={20} className="text-[#1e4070]" strokeWidth={2.5} />
              </button>
            </div>

            {/* Form Content - Scrollable Body */}
            <div className="flex-1 overflow-y-auto px-5 py-4">
              <div className="space-y-4">
                {/* No Anggota Field with Autocomplete */}
                <div>
                  <label className="block text-sm font-semibold text-[#1e4070] mb-2">
                    Nomor Anggota
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="Ketik minimal 3 karakter"
                      value={noAnggotaSearch}
                      onChange={(e) => {
                        setNoAnggotaSearch(e.target.value);
                        if (e.target.value.length >= 3) {
                          setShowNoAnggotaDropdown(true);
                        } else {
                          setShowNoAnggotaDropdown(false);
                        }
                      }}
                      className="w-full px-4 py-2.5 bg-white rounded-xl border border-gray-200 text-sm text-gray-700 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                    />
                    {/* Dropdown */}
                    {showNoAnggotaDropdown && (
                      <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-xl shadow-lg max-h-48 overflow-y-auto z-10">
                        {noAnggotaOptionsLoading ? (
                          <div className="px-4 py-3 text-sm text-gray-500">Memuat...</div>
                        ) : noAnggotaOptions.length === 0 ? (
                          <div className="px-4 py-3 text-sm text-gray-500">Tidak ada data dari Firebird</div>
                        ) : (
                          noAnggotaOptions.map((item) => (
                            <button
                              key={item.noAnggota}
                              onClick={() => handleSelectNoAnggota(item.noAnggota, item.nama)}
                              className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-amber-50 transition-colors"
                            >
                              {item.noAnggota} – {item.nama}
                            </button>
                          ))
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Nama Field (Auto-filled) */}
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

                {/* ID Kelompok (ID_KS) — autocomplete */}
                <div>
                  <label className="block text-sm font-semibold text-[#1e4070] mb-2">
                    ID Kelompok
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="Ketik minimal 3 karakter ID Kelompok / Nama Kelompok"
                      value={idKSSearch}
                      onChange={(e) => {
                        setIDKSSearch(e.target.value);
                        if (e.target.value.trim().length >= 3) {
                          setShowIDKSDropdown(true);
                        } else {
                          setShowIDKSDropdown(false);
                        }
                      }}
                      className="w-full px-4 py-2.5 bg-white rounded-xl border border-gray-200 text-sm text-gray-700 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                    />
                    {/* Dropdown */}
                    {showIDKSDropdown && (
                      <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-xl shadow-lg max-h-48 overflow-y-auto z-10">
                        {idKSSearch.trim().length < 3 ? (
                          <div className="px-4 py-2 text-xs text-gray-500">
                            Ketik minimal 3 karakter.
                          </div>
                        ) : idKSLoading ? (
                          <div className="px-4 py-2 text-xs text-gray-500">
                            Memuat...
                          </div>
                        ) : idKSError ? (
                          <div className="px-4 py-2 text-xs text-red-600">
                            {idKSError}
                          </div>
                        ) : idKSOptions.length === 0 ? (
                          <div className="px-4 py-2 text-xs text-gray-500">
                            Tidak ada hasil.
                          </div>
                        ) : (
                          idKSOptions.map((item) => (
                            <button
                              key={item.id}
                              onClick={() =>
                                handleSelectIDKS(item.idKelompok, item.namaKelompok)
                              }
                              className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-amber-50 transition-colors"
                            >
                              {item.idKelompok} – {item.namaKelompok}
                            </button>
                          ))
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* ID KS Asal Field */}
                <div>
                  <label className="block text-sm font-semibold text-[#1e4070] mb-2">
                    ID KS Asal <span className="font-normal text-gray-500">(opsional)</span>
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="Opsional — ketik minimal 3 karakter untuk mencari"
                      value={idKSAsalSearch}
                      onChange={(e) => {
                        setIDKSAsalSearch(e.target.value);
                        if (e.target.value.trim().length >= 3) {
                          setShowIDKSAsalDropdown(true);
                        } else {
                          setShowIDKSAsalDropdown(false);
                        }
                      }}
                      className="w-full px-4 py-2.5 bg-white rounded-xl border border-gray-200 text-sm text-gray-700 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                    />
                    {/* Dropdown */}
                    {showIDKSAsalDropdown && (
                      <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-xl shadow-lg max-h-48 overflow-y-auto z-10">
                        {idKSAsalSearch.trim().length < 3 ? (
                          <div className="px-4 py-2 text-xs text-gray-500">
                            Ketik minimal 3 karakter.
                          </div>
                        ) : idKSAsalLoading ? (
                          <div className="px-4 py-2 text-xs text-gray-500">
                            Memuat...
                          </div>
                        ) : idKSAsalError ? (
                          <div className="px-4 py-2 text-xs text-red-600">
                            {idKSAsalError}
                          </div>
                        ) : idKSAsalOptions.length === 0 ? (
                          <div className="px-4 py-2 text-xs text-gray-500">
                            Tidak ada hasil.
                          </div>
                        ) : (
                          idKSAsalOptions.map((item) => (
                            <button
                              key={item.id}
                              onClick={() =>
                                handleSelectIDKSAsal(item.idKelompok, item.namaKelompok)
                              }
                              className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-amber-50 transition-colors"
                            >
                              {item.idKelompok} – {item.namaKelompok}
                            </button>
                          ))
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Tanggal MTS Field */}
              <div>
                <AppDatePicker
                  label="Tanggal MTS (opsional)"
                  value={formData.tanggalMTS || null}
                  onChange={(v) =>
                    setFormData((prev) => ({
                      ...prev,
                      tanggalMTS: v ?? "",
                    }))
                  }
                />
              </div>

              {/* Tahun Aktif Field */}
              <div>
                <AppDatePicker
                  label="Tahun Aktif"
                  value={formData.tahunAktif || null}
                  onChange={(v) =>
                    setFormData((prev) => ({
                      ...prev,
                      tahunAktif: v ?? "",
                    }))
                  }
                />
              </div>

              {/* Tanggal JA Field */}
              <div>
                <AppDatePicker
                  label="Tanggal JA"
                  value={formData.tanggalJA || null}
                  onChange={(v) =>
                    setFormData((prev) => ({
                      ...prev,
                      tanggalJA: v ?? "",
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
                  setShowAddForm(false);
                  setShowEditForm(false);
                  resetForm();
                }}
                className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-700 py-2.5 rounded-xl font-medium"
              >
                Batal
              </Button>
              <Button
                onClick={() => {
                  if (showAddForm) {
                    setShowAddConfirmDialog(true);
                  } else {
                    setShowEditConfirmDialog(true);
                  }
                }}
                disabled={!formData.noAnggota || !formData.nama}
                className={`flex-1 py-2.5 rounded-xl font-medium transition-all ${
                  formData.noAnggota && formData.nama
                    ? "bg-[#1e4070] hover:bg-[#2a5294] text-white shadow-md"
                    : "bg-gray-300 text-gray-500 cursor-not-allowed"
                }`}
              >
                {showAddForm ? "Simpan" : "Ubah"}
              </Button>
            </div>
          </div>
        </div>
      )}

      <CrudActionDialog
        open={showDeleteDialog}
        onOpenChange={setShowDeleteDialog}
        variant="delete-confirm"
        title="Hapus Data Anggota"
        description={
          <>
            Apakah Anda yakin ingin menghapus data anggota{" "}
            <span className="font-semibold text-[#1e4070]">
              {selectedMember?.nama}
            </span>
            ? Tindakan ini tidak dapat dibatalkan.
          </>
        }
        onConfirm={handleDeleteMember}
      />

      <CrudActionDialog
        open={showAddConfirmDialog}
        onOpenChange={setShowAddConfirmDialog}
        variant="create-confirm"
        title="Simpan Data Anggota"
        description={
          <>
            Apakah Anda yakin ingin menyimpan data anggota{" "}
            <span className="font-semibold text-[#1e4070]">
              {formData.nama}
            </span>
            ?
          </>
        }
        onConfirm={handleAddMember}
      />

      <CrudActionDialog
        open={showEditConfirmDialog}
        onOpenChange={setShowEditConfirmDialog}
        variant="update-confirm"
        title="Ubah Data Anggota"
        confirmLabel="Ubah"
        description={
          <>
            Apakah Anda yakin ingin mengubah data anggota{" "}
            <span className="font-semibold text-[#1e4070]">
              {formData.nama}
            </span>
            ?
          </>
        }
        onConfirm={handleEditMember}
      />

      <CrudActionDialog
        open={showAddSuccessDialog}
        onOpenChange={setShowAddSuccessDialog}
        variant="success"
        title="Berhasil Ditambah"
        description={
          <>
            Data anggota{" "}
            <span className="font-semibold text-[#1e4070]">
              {formData.nama}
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
            Data anggota{" "}
            <span className="font-semibold text-[#1e4070]">
              {formData.nama}
            </span>{" "}
            berhasil diubah!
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
            Data anggota{" "}
            <span className="font-semibold text-[#1e4070]">
              {selectedMember?.nama}
            </span>{" "}
            berhasil dihapus!
          </>
        }
        onConfirm={handleCloseDeleteSuccess}
      />
    </div>
  );
}
