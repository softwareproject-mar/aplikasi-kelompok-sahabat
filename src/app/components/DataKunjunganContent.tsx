import { useState, useRef, useEffect } from "react";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  FileText,
  Table,
  X,
  Camera,
  MapPin,
  RefreshCw,
} from "lucide-react";
import { Capacitor } from "@capacitor/core";
import { App } from "@capacitor/app";
import { Camera as CapacitorCamera, CameraResultType, CameraSource } from "@capacitor/camera";
import {
  createKunjungan,
  deleteKunjungan,
  exportKunjunganExcel,
  exportKunjunganPdf,
  getKunjunganList,
  KUNJUNGAN_PUBLIC_BASE_PATH,
  KunjunganItem,
  updateKunjungan,
} from "../../services/dataKunjunganService";
import { formatApiErrorMessage } from "../../lib/apiResource";
import type { AnggotaDto } from "../../services/anggotaService";
import { fetchAnggotaOptionsForDataForms } from "../../services/kelompokAnggotaSearch";
import { useAuth } from "../../state/authStore";
import { AppDatePicker } from "./ui/AppDatePicker";
import { ItemsPerPageDropdown } from "./ui/ItemsPerPageDropdown";
import { saveBackendExportBlob } from "../../services/exportService";
import { toast } from "sonner";
import { CrudActionDialog } from "./shared/CrudActionDialog";
import { useDebouncedValue } from "../../hooks/useDebouncedValue";
import { AdminDataKunjunganReport } from "./AdminDataKunjunganReport";

const GPS_TIMEOUT_MS = 15000;
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL as string | undefined;
const GPS_FALLBACK_TIMEOUT_MS = 25000;

type LocationFailReason = "permission" | "provider" | "timeout" | "unknown";

function requestLocationOnce(
  options: PositionOptions
): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, options);
  });
}

function mapGeolocationErrorToMessage(error: unknown): {
  reason: LocationFailReason;
  message: string;
} {
  const geoError = error as GeolocationPositionError | undefined;
  const code = geoError?.code;

  if (code === 1) {
    return {
      reason: "permission",
      message:
        "Izin lokasi ditolak. Buka pengaturan aplikasi dan izinkan akses lokasi, lalu tekan Coba lagi.",
    };
  }
  if (code === 2) {
    return {
      reason: "provider",
      message:
        "Lokasi perangkat belum tersedia. Pastikan GPS aktif dan tunggu beberapa detik, lalu tekan Coba lagi.",
    };
  }
  if (code === 3) {
    return {
      reason: "timeout",
      message:
        "Pengambilan lokasi timeout. Pastikan GPS aktif dan akurasi lokasi tinggi, lalu tekan Coba lagi.",
    };
  }

  return {
    reason: "unknown",
    message:
      "Tidak bisa mengambil lokasi. Pastikan GPS/lokasi aktif, lalu tekan Coba lagi.",
  };
}

/** Kandidat URL preview: sama pakem path publik seperti di dataKunjunganService. */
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
    // Ignore invalid URL; biarkan kandidat awal dipakai.
  }

  return out;
}

function buildGoogleMapsUrl(latitude: number, longitude: number): string {
  return `https://www.google.com/maps?q=${latitude},${longitude}`;
}

function SearchDropdown({
  label,
  value,
  options,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (v: string) => void;
  placeholder: string;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState(value);
  const filtered = options.filter((o) => o.toLowerCase().includes(query.toLowerCase()));
  const shouldShowDropdown = open && query.length >= 3 && filtered.length > 0;

  return (
    <div>
      <label className="block text-sm font-semibold text-[#1e4070] mb-2">{label}</label>
      <div className="relative">
        <input
          type="text"
          className="w-full px-4 py-2.5 bg-white rounded-xl border border-gray-200 text-sm text-gray-700 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
          placeholder={placeholder}
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            onChange(e.target.value);
            setOpen(true);
          }}
        />
        {shouldShowDropdown && (
          <div className="absolute z-[60] top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-xl shadow-lg max-h-48 overflow-y-auto">
            {filtered.map((opt) => (
              <button
                key={opt}
                type="button"
                className="w-full px-4 py-2.5 text-left text-sm text-gray-700 hover:bg-amber-50 transition-colors"
                onMouseDown={() => {
                  onChange(opt);
                  setQuery(opt);
                  setOpen(false);
                }}
              >
                {opt}
              </button>
            ))}
          </div>
        )}
        {open && <div className="fixed inset-0 z-50" onMouseDown={() => setOpen(false)} />}
      </div>
    </div>
  );
}

export function DataKunjunganContent() {
  const { user } = useAuth();
  const [data, setData] = useState<KunjunganItem[]>([]);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search);
  const [loadingData, setLoadingData] = useState(false);
  const [listError, setListError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [showForm, setShowForm] = useState(false);
  const [editItem, setEditItem] = useState<KunjunganItem | null>(null);
  const [deleteItem, setDeleteItem] = useState<KunjunganItem | null>(null);
  const [formNoAnggota, setFormNoAnggota] = useState("");
  const [formTanggal, setFormTanggal] = useState("");
  const [formKegiatan, setFormKegiatan] = useState("");
  const [formIdPIC, setFormIdPIC] = useState("");
  const [formPeserta, setFormPeserta] = useState("");
  const [formFoto, setFormFoto] = useState<string | null>(null);
  const [formPhotoFile, setFormPhotoFile] = useState<File | null>(null);
  const [formLat, setFormLat] = useState<number | null>(null);
  const [formLng, setFormLng] = useState<number | null>(null);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [showCameraOverlay, setShowCameraOverlay] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Autocomplete No Anggota (pola sama seperti SekretarisKSDataScreen)
  const [anggotaSearch, setAnggotaSearch] = useState("");
  const [anggotaOptions, setAnggotaOptions] = useState<AnggotaDto[]>([]);
  const [showAnggotaDropdown, setShowAnggotaDropdown] = useState(false);
  const [isLoadingAnggota, setIsLoadingAnggota] = useState(false);

  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(5);
  const [lastPage, setLastPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  const [formError, setFormError] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [showImagePreview, setShowImagePreview] = useState(false);
  const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null);
  const [previewCandidates, setPreviewCandidates] = useState<string[]>([]);
  const [previewCandidateIndex, setPreviewCandidateIndex] = useState(0);
  const [previewLoadError, setPreviewLoadError] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [showSaveConfirmDialog, setShowSaveConfirmDialog] = useState(false);
  const [showSaveSuccessDialog, setShowSaveSuccessDialog] = useState(false);
  const [showDeleteSuccessDialog, setShowDeleteSuccessDialog] = useState(false);
  const locationRequestIdRef = useRef(0);
  const lastLocationFailReasonRef = useRef<LocationFailReason | null>(null);
  const pendingRetryOnActiveRef = useRef(false);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        setLoadingData(true);
        setListError(null);
        const res = await getKunjunganList({
          page: currentPage,
          per_page: itemsPerPage,
          search: debouncedSearch.trim() || undefined,
        });
        if (cancelled) return;
        setData(res.items);
        setLastPage(res.meta?.last_page ?? 1);
        setTotalItems(res.meta?.total ?? res.items.length);
      } catch (e) {
        if (cancelled) return;
        const message = formatApiErrorMessage(e);
        setListError(message);
        toast.error(message);
        setData([]);
      } finally {
        if (!cancelled) {
          setLoadingData(false);
        }
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [refreshKey, currentPage, itemsPerPage, debouncedSearch]);

  const totalPages = lastPage;
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginated = data;

  const resetForm = () => {
    setFormNoAnggota("");
    setFormTanggal("");
    setFormKegiatan("");
    setFormIdPIC("");
    setFormPeserta("");
    setFormFoto(null);
    setFormPhotoFile(null);
    setFormLat(null);
    setFormLng(null);
    setLocationError(null);
    handleCloseCamera();

    // reset autocomplete Anggota
    setAnggotaSearch("");
    setAnggotaOptions([]);
    setShowAnggotaDropdown(false);
    setIsLoadingAnggota(false);

    setFormError(null);
    setApiError(null);
  };

  const openAdd = () => {
    setEditItem(null);
    resetForm();
    setShowForm(true);
  };

  const openEdit = (item: KunjunganItem) => {
    setEditItem(item);
    setFormNoAnggota(item.noAnggota);
    setFormTanggal(item.tanggal);
    setFormKegiatan(item.kegiatan);
    setFormIdPIC(item.idPIC);
    setFormPeserta(String(item.peserta));
    setFormFoto(item.foto || null);
    setFormLat(item.latitude ?? null);
    setFormLng(item.longitude ?? null);
    setFormError(null);
    setApiError(null);
    setShowForm(true);
  };

  const requestSave = () => {
    if (
      !formNoAnggota ||
      !formTanggal ||
      !formKegiatan ||
      !formIdPIC ||
      !formPeserta ||
      (!editItem && !formPhotoFile)
    ) {
      setFormError("Lengkapi semua field dan ambil foto bukti kunjungan sebelum menyimpan.");
      setApiError(null);
      return;
    }
    setFormError(null);
    setApiError(null);
    setShowSaveConfirmDialog(true);
  };

  const executeSave = async () => {
    setFormError(null);
    setApiError(null);
    setIsSaving(true);

    try {
      const payload = {
        NO_AGT: formNoAnggota,
        TGL_KUN: formTanggal,
        KEGIATAN: formKegiatan,
        ID_PIC: formIdPIC,
        JLH_PESERTA: parseInt(formPeserta, 10),
        photo: formPhotoFile ?? undefined,
        latitude: formLat ?? undefined,
        longitude: formLng ?? undefined,
      };
      if (editItem) {
        await updateKunjungan(editItem.noUrt, payload);
      } else {
        await createKunjungan(payload);
      }

      setFormError(null);
      setApiError(null);
      setShowSaveConfirmDialog(false);
      setRefreshKey((v) => v + 1);
      setShowForm(false);
      resetForm();
      setEditItem(null);
      setShowSaveSuccessDialog(true);
    } catch (e) {
      const err = e as Error & { status?: number; body?: { errors?: Record<string, string[]> } };
      console.error("Gagal menyimpan data kunjungan", e);
      setShowSaveConfirmDialog(false);
      if (err.status === 0) {
        setApiError("Tidak dapat terhubung ke server. Periksa koneksi internet dan pastikan backend aktif, lalu coba lagi.");
      } else if (err.status === 401) {
        setApiError("Sesi login Anda telah berakhir. Silakan login ulang lalu coba simpan kembali data kunjungan.");
      } else {
        const detail = formatApiErrorMessage(e);
        const code =
          err.status != null && err.status > 0 ? ` (HTTP ${err.status})` : "";
        setApiError(
          detail && detail !== "Terjadi kesalahan. Silakan coba lagi."
            ? `${detail}${code}`
            : `Terjadi kesalahan saat menyimpan.${code} Coba lagi atau hubungi admin.`
        );
      }
    } finally {
      setIsSaving(false);
    }
  };

  const executeDelete = async () => {
    if (!deleteItem) return;
    try {
      setIsSaving(true);
      await deleteKunjungan(deleteItem.noUrt);
      setDeleteItem(null);
      setRefreshKey((v) => v + 1);
      setShowDeleteSuccessDialog(true);
    } catch (e) {
      setApiError(formatApiErrorMessage(e));
      setDeleteItem(null);
    } finally {
      setIsSaving(false);
    }
  };

  const openImagePreview = (imageUrl?: string) => {
    try {
      const safeInputUrl = (imageUrl ?? "").trim();
      const candidates = buildPreviewCandidates(safeInputUrl);
      setPreviewCandidates(candidates);
      setPreviewCandidateIndex(0);
      setPreviewLoadError(null);
      setPreviewImageUrl(candidates[0] ?? safeInputUrl ?? null);
      setShowImagePreview(true);

      if (!safeInputUrl) {
        setPreviewLoadError("URL gambar kosong/tidak valid.");
        return;
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      toast.error(`openImagePreview error: ${msg}`);
      setPreviewLoadError(msg);
      setShowImagePreview(true);
    }
  };

  const closeImagePreview = () => {
    setShowImagePreview(false);
    setPreviewImageUrl(null);
    setPreviewCandidates([]);
    setPreviewCandidateIndex(0);
    setPreviewLoadError(null);
  };

  const handleCloseCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setShowCameraOverlay(false);
    setCameraError(null);
  };

  const handleOpenCamera = async () => {
    setCameraError(null);
    const platform = Capacitor.getPlatform();

    if (platform !== "web") {
      try {
        const image = await CapacitorCamera.getPhoto({
          source: CameraSource.Camera,
          resultType: CameraResultType.DataUrl,
          quality: 90,
        });
        const dataUrl = image.dataUrl;
        if (!dataUrl) return;
        setFormFoto(dataUrl);
        const res = await fetch(dataUrl);
        const blob = await res.blob();
        const file = new File([blob], "capture.jpg", { type: "image/jpeg" });
        setFormPhotoFile(file);
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Tidak dapat mengakses kamera";
        setCameraError(msg);
      }
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setShowCameraOverlay(true);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Tidak dapat mengakses kamera";
      setCameraError(msg);
    }
  };

  const handleCapturePhoto = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0);
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const file = new File([blob], "capture.jpg", { type: "image/jpeg" });
        setFormPhotoFile(file);
        const reader = new FileReader();
        reader.onload = (ev) => setFormFoto(ev.target?.result as string);
        reader.readAsDataURL(blob);
        handleCloseCamera();
      },
      "image/jpeg",
      0.9
    );
  };

  const requestLocationWithRetry = async (): Promise<GeolocationPosition> => {
    try {
      return await requestLocationOnce({
        enableHighAccuracy: false,
        timeout: GPS_TIMEOUT_MS,
        maximumAge: 0,
      });
    } catch (firstError) {
      const firstMapped = mapGeolocationErrorToMessage(firstError);
      if (firstMapped.reason !== "provider" && firstMapped.reason !== "timeout") {
        throw firstError;
      }

      return requestLocationOnce({
        enableHighAccuracy: true,
        timeout: GPS_FALLBACK_TIMEOUT_MS,
        maximumAge: 0,
      });
    }
  };

  const handleAmbilLokasi = async () => {
    setLocationError(null);
    pendingRetryOnActiveRef.current = false;

    if (!navigator.geolocation) {
      setLocationError("Geolokasi tidak didukung pada perangkat ini.");
      setGpsLoading(false);
      return;
    }

    const requestId = ++locationRequestIdRef.current;
    setGpsLoading(true);

    try {
      const pos = await requestLocationWithRetry();
      if (requestId !== locationRequestIdRef.current) {
        return;
      }

      setFormLat(parseFloat(pos.coords.latitude.toFixed(6)));
      setFormLng(parseFloat(pos.coords.longitude.toFixed(6)));
      setLocationError(null);
      lastLocationFailReasonRef.current = null;
      pendingRetryOnActiveRef.current = false;
    } catch (error) {
      if (requestId !== locationRequestIdRef.current) {
        return;
      }

      const mapped = mapGeolocationErrorToMessage(error);
      lastLocationFailReasonRef.current = mapped.reason;
      pendingRetryOnActiveRef.current =
        mapped.reason === "provider" || mapped.reason === "timeout";
      setLocationError(mapped.message);
    } finally {
      if (requestId !== locationRequestIdRef.current) {
        return;
      }
      setGpsLoading(false);
    }
  };

  useEffect(() => {
    let listener: { remove: () => Promise<void> } | null = null;
    let cancelled = false;

    const bindAppStateListener = async () => {
      listener = await App.addListener("appStateChange", ({ isActive }) => {
        if (!isActive) return;
        if (!pendingRetryOnActiveRef.current) return;
        if (
          lastLocationFailReasonRef.current !== "provider" &&
          lastLocationFailReasonRef.current !== "timeout"
        ) {
          return;
        }

        pendingRetryOnActiveRef.current = false;
        void handleAmbilLokasi();
      });
      if (cancelled) {
        void listener.remove();
      }
    };

    void bindAppStateListener();

    return () => {
      cancelled = true;
      if (listener) {
        void listener.remove();
      }
    };
  }, []);

  useEffect(() => {
    return () => {
      // invalidate request in-flight agar callback lama tidak menimpa state baru
      locationRequestIdRef.current += 1;
    };
  }, []);

  useEffect(() => {
    if (formLat != null && formLng != null) {
      lastLocationFailReasonRef.current = null;
      pendingRetryOnActiveRef.current = false;
    }
  }, [formLat, formLng]);

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    };
  }, []);

  const handleExportPDF = async () => {
    if (data.length === 0) {
      toast.error("Tidak ada data untuk diexport");
      return;
    }
    setIsExporting(true);
    try {
      const { blob, filename } = await exportKunjunganPdf({
        search: debouncedSearch.trim() || undefined,
      });
      await saveBackendExportBlob(blob, filename, "application/pdf");
    } catch (error: any) {
      toast.error(error?.message || "Gagal export PDF Data Kunjungan.");
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportExcel = async () => {
    if (data.length === 0) {
      toast.error("Tidak ada data untuk diexport");
      return;
    }
    setIsExporting(true);
    try {
      const { blob, filename } = await exportKunjunganExcel({
        search: debouncedSearch.trim() || undefined,
      });
      await saveBackendExportBlob(
        blob,
        filename,
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
      );
    } catch (error: any) {
      toast.error(error?.message || "Gagal export Excel Data Kunjungan.");
    } finally {
      setIsExporting(false);
    }
  };

  const handleOpenMap = (latitude: number, longitude: number) => {
    const mapUrl = buildGoogleMapsUrl(latitude, longitude);
    window.open(mapUrl, "_blank", "noopener,noreferrer");
  };

  const isFormValid = formNoAnggota && formTanggal && formKegiatan && formIdPIC && formPeserta && formFoto;

  if (user?.role !== "user") {
    return <AdminDataKunjunganReport />;
  }

  return (
    <div className="flex flex-col flex-1 min-h-0 bg-gradient-to-b from-gray-50 to-white">
      {/* Action Buttons Area - sama seperti Anggota */}
      <div className="px-4 pt-4 pb-3">
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <button
            onClick={openAdd}
            className="flex items-center gap-1.5 px-3 py-1.5 h-9 bg-[#1e4070] hover:bg-[#2a5294] text-white rounded-xl text-sm transition-all active:scale-95 font-medium"
          >
            <Plus size={16} strokeWidth={2.5} />
            Tambah
          </button>
          <div className="flex items-center gap-2">
            <button
              onClick={handleExportPDF}
              disabled={isExporting}
              className="w-9 h-9 flex items-center justify-center bg-red-500 hover:bg-red-600 text-white rounded-xl transition-all active:scale-95 disabled:opacity-60 disabled:cursor-not-allowed"
              title="Export PDF data kunjungan yang Anda input"
            >
              <FileText size={16} strokeWidth={2.5} />
            </button>
            <button
              onClick={handleExportExcel}
              disabled={isExporting}
              className="w-9 h-9 flex items-center justify-center bg-green-600 hover:bg-green-700 text-white rounded-xl transition-all active:scale-95 disabled:opacity-60 disabled:cursor-not-allowed"
              title="Export Excel data kunjungan yang Anda input"
            >
              <Table size={16} strokeWidth={2.5} className="text-white" />
            </button>
          </div>
        </div>
      </div>

      {/* Search Bar - sama seperti Anggota */}
      <div className="px-4 pb-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
          <input
            type="text"
            placeholder="Cari data kunjungan"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full pl-10 pr-4 py-2.5 bg-white rounded-xl border border-gray-200 text-sm text-gray-700 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500 shadow-sm"
          />
        </div>
      </div>

      {/* Table - sama seperti Anggota (list & ukuran) */}
      <div className="flex-1 overflow-auto min-h-0 px-4 pb-6">
        <div className="bg-white rounded-2xl shadow-md border border-gray-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-gradient-to-r from-amber-50 to-amber-100 border-b border-amber-200">
                <tr>
                  {[
                    "No",
                    "Nomor Anggota",
                    "Tanggal",
                    "Kegiatan",
                    "ID PIC",
                    "Peserta",
                    "Latitude",
                    "Longitude",
                    "Peta",
                    "Bukti",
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
                {totalItems === 0 ? (
                  <tr>
                    <td colSpan={11} className="px-3 py-8 text-center text-sm text-gray-500">
                      {loadingData
                        ? "Memuat data kunjungan..."
                        : listError || "Tidak ada data kunjungan ditemukan"}
                    </td>
                  </tr>
                ) : (
                  paginated.map((item, index) => (
                    <tr key={item.id} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                      <td className="px-3 py-3 text-gray-700">
                        {startIndex + index + 1}
                      </td>
                      <td className="px-3 py-3 text-gray-700">{item.noAnggota}</td>
                      <td className="px-3 py-3 text-gray-700">{item.tanggal}</td>
                      <td className="px-3 py-3 text-gray-700">{item.kegiatan}</td>
                      <td className="px-3 py-3 text-gray-700">{item.idPIC}</td>
                      <td className="px-3 py-3 text-gray-700">{item.peserta}</td>
                      <td className="px-3 py-3 text-gray-700">
                        {item.latitude ?? "-"}
                      </td>
                      <td className="px-3 py-3 text-gray-700">
                        {item.longitude ?? "-"}
                      </td>
                      <td className="px-3 py-3 text-gray-700">
                        {typeof item.latitude === "number" && typeof item.longitude === "number" ? (
                          <button
                            type="button"
                            onClick={() => handleOpenMap(item.latitude as number, item.longitude as number)}
                            className="px-2 py-1 text-xs font-semibold text-emerald-700 bg-emerald-50 rounded-md hover:bg-emerald-100 transition-colors"
                          >
                            Lihat Peta
                          </button>
                        ) : (
                          "-"
                        )}
                      </td>
                      <td className="px-3 py-3 text-gray-700">
                        {item.foto ? (
                          <button
                            type="button"
                            onClick={() => openImagePreview(item.foto!)}
                            className="px-2 py-1 text-xs font-semibold text-blue-700 bg-blue-50 rounded-md hover:bg-blue-100 transition-colors"
                          >
                            Lihat
                          </button>
                        ) : (
                          "-"
                        )}
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => openEdit(item)}
                            className="p-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-600 transition-colors active:scale-95"
                          >
                            <Pencil size={14} strokeWidth={2.2} />
                          </button>
                          <button
                            onClick={() => setDeleteItem(item)}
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
                  id="kunjungan-page-size"
                  value={itemsPerPage}
                  onChange={(n) => {
                    setItemsPerPage(n);
                    setCurrentPage(1);
                  }}
                  disabled={loadingData}
                />
                <span className="text-[11px] text-[#999]">/ halaman</span>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1 || loadingData}
                  className={`w-7 h-7 rounded-md flex items-center justify-center transition-all ${
                    currentPage === 1 || loadingData
                      ? "bg-[#f5f5f5] text-[#ccc] cursor-not-allowed"
                      : "bg-[#1e4d7b] text-white hover:bg-[#163a5f] active:scale-95"
                  }`}
                >
                  {"<"}
                </button>
                <div className="text-[14px] font-medium">
                  <span className="text-[var(--brand-orange-500)]">
                    {Math.min(currentPage, totalPages)}
                  </span>
                  <span className="text-[#ccc] mx-1">/</span>
                  <span className="text-[#1e4d7b]">{totalPages}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={currentPage >= totalPages || loadingData}
                  className={`w-7 h-7 rounded-md flex items-center justify-center transition-all ${
                    currentPage >= totalPages || loadingData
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

      {/* Add / Edit popup - dari design Data Kunjungan */}
      {showForm && (
        <div
          className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setShowForm(false);
              resetForm();
            }
          }}
        >
          <div className="w-[92%] max-w-[360px] bg-white rounded-3xl flex flex-col max-h-[85vh] shadow-2xl overflow-hidden">
            <div className="app-brand-form-header">
              <h2 className="text-lg font-bold text-[#1e4070]">
                {editItem ? "Ubah Data Kunjungan" : "Tambah Data Kunjungan"}
              </h2>
              <button
                onClick={() => {
                  setShowForm(false);
                  resetForm();
                }}
                className="p-1.5 rounded-lg hover:bg-white/20 transition-colors"
              >
                <X size={20} className="text-[#1e4070]" strokeWidth={2.5} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-5 py-4">
              <div className="space-y-4">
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
                        setFormNoAnggota(v);
                        if (v.trim().length >= 3) {
                          setShowAnggotaDropdown(true);
                          void (async () => {
                            try {
                              setIsLoadingAnggota(true);
                              const options = await fetchAnggotaOptionsForDataForms({
                                search: v.trim(),
                                userRole: user?.role,
                              });
                              setAnggotaOptions(options);
                            } catch (err) {
                              console.error("Gagal memuat data anggota untuk autocomplete kunjungan", err);
                              setAnggotaOptions([]);
                            } finally {
                              setIsLoadingAnggota(false);
                            }
                          })();
                        } else {
                          setShowAnggotaDropdown(false);
                          setAnggotaOptions([]);
                        }
                      }}
                      placeholder="Ketik minimal 3 karakter Nomor Anggota / Nama"
                      className="w-full px-4 py-2.5 bg-white rounded-xl border border-gray-200 text-sm text-gray-700 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                    />
                    {showAnggotaDropdown && (
                      <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-xl shadow-lg max-h-48 overflow-y-auto z-20">
                        {isLoadingAnggota ? (
                          <div className="px-4 py-2 text-xs text-gray-500">
                            Memuat...
                          </div>
                        ) : anggotaOptions.length === 0 ? (
                          <div className="px-4 py-2 text-xs text-gray-500">
                            Tidak ada hasil.
                          </div>
                        ) : (
                          anggotaOptions.map((agt) => (
                            <button
                              key={agt.NO_AGT}
                              type="button"
                              onClick={() => {
                                setFormNoAnggota(agt.NO_AGT);
                                setAnggotaSearch(`${agt.NO_AGT} – ${agt.NAMA}`);
                                setShowAnggotaDropdown(false);
                              }}
                              className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-amber-50 transition-colors"
                            >
                              {agt.NO_AGT} – {agt.NAMA}
                            </button>
                          ))
                        )}
                      </div>
                    )}
                  </div>
                </div>
                <div>
                  <AppDatePicker
                    label="Tanggal Kunjungan"
                    value={formTanggal || null}
                    onChange={(v) => setFormTanggal(v ?? "")}
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-[#1e4070] mb-2">Kegiatan</label>
                  <input
                    type="text"
                    value={formKegiatan}
                    onChange={(e) => setFormKegiatan(e.target.value)}
                    placeholder="Masukkan kegiatan"
                    className="w-full px-4 py-2.5 bg-white rounded-xl border border-gray-200 text-sm text-gray-700 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-[#1e4070] mb-2">ID PIC</label>
                  <input
                    type="text"
                    value={formIdPIC}
                    onChange={(e) => setFormIdPIC(e.target.value)}
                    placeholder="Masukkan ID PIC"
                    className="w-full px-4 py-2.5 bg-white rounded-xl border border-gray-200 text-sm text-gray-700 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-[#1e4070] mb-2">Jumlah Peserta</label>
                  <input
                    type="number"
                    min={1}
                    value={formPeserta}
                    onChange={(e) => setFormPeserta(e.target.value)}
                    placeholder="Masukkan jumlah peserta"
                    className="w-full px-4 py-2.5 bg-white rounded-xl border border-gray-200 text-sm text-gray-700 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-[#1e4070] mb-2">Bukti Kunjungan</label>
                  {!formFoto ? (
                    <button
                      type="button"
                      onClick={handleOpenCamera}
                      className="w-full border-2 border-dashed border-[var(--brand-orange-500)] rounded-xl bg-[#fffbf0] flex flex-col items-center justify-center gap-1.5 py-6 cursor-pointer"
                    >
                      <Camera size={28} className="text-[var(--brand-orange-500)]" />
                      <span className="text-[var(--brand-orange-500)] text-sm font-semibold">Ambil foto bukti kunjungan</span>
                      <span className="text-gray-400 text-xs">Klik untuk membuka kamera</span>
                    </button>
                  ) : (
                    <div className="rounded-xl overflow-hidden border-2 border-[var(--brand-orange-500)]">
                      <img src={formFoto} alt="bukti" className="w-full object-cover max-h-[140px] block" />
                      <div className="bg-[#fffbf0] p-2.5">
                        <button
                          type="button"
                          onClick={() => {
                            setFormFoto(null);
                            setFormPhotoFile(null);
                            handleOpenCamera();
                          }}
                          className="flex items-center gap-1.5 bg-[#1a2e5a] text-white border-none rounded-lg py-1.5 px-2.5 text-xs font-semibold cursor-pointer"
                        >
                          <RefreshCw size={11} />
                          Ambil ulang foto
                        </button>
                      </div>
                    </div>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-semibold text-[#1e4070] mb-2">Lokasi</label>
                  <div className="w-full border-2 border-dashed border-gray-200 rounded-xl bg-[#fffbf0] p-4">
                    {!formLat ? (
                      gpsLoading ? (
                        <div className="flex items-center gap-2">
                          <RefreshCw size={16} className="text-[var(--brand-orange-500)] animate-spin" />
                          <span className="text-xs text-gray-500">Mengambil lokasi GPS...</span>
                        </div>
                      ) : locationError ? (
                        <div className="flex flex-col gap-2">
                          <p className="text-sm text-red-600 m-0">{locationError}</p>
                          <button
                            type="button"
                            onClick={handleAmbilLokasi}
                            className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-[var(--brand-orange-500)] hover:bg-[var(--brand-orange-600)] text-white rounded-xl text-sm font-semibold transition-colors"
                          >
                            <MapPin size={18} />
                            Coba lagi
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={handleAmbilLokasi}
                          disabled={gpsLoading}
                          className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-[var(--brand-orange-500)] hover:bg-[var(--brand-orange-600)] disabled:opacity-50 text-white rounded-xl text-sm font-semibold transition-colors"
                        >
                          <MapPin size={18} />
                          Ambil Lokasi
                        </button>
                      )
                    ) : (
                      <div>
                        <div className="flex items-start gap-1.5 mb-2">
                          <MapPin size={12} className="text-[var(--brand-orange-500)] mt-0.5 flex-shrink-0" />
                          <div>
                            <p className="text-xs text-gray-600 m-0"><b>Latitude:</b> {formLat}</p>
                            <p className="text-xs text-gray-600 m-0"><b>Longitude:</b> {formLng}</p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={handleAmbilLokasi}
                          disabled={gpsLoading}
                          className="flex items-center gap-1.5 text-[#1e4070] text-xs font-semibold hover:underline"
                        >
                          <RefreshCw size={11} />
                          Ambil Ulang Lokasi
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
            {(formError || apiError) && (
              <div className="px-5 py-2 bg-gray-50 border-t border-gray-100 flex-shrink-0">
                {formError && (
                  <p className="text-sm text-amber-700 m-0">{formError}</p>
                )}
                {apiError && (
                  <p className="text-sm text-red-600 m-0">{apiError}</p>
                )}
              </div>
            )}
            <div className="flex gap-3 px-5 py-3 bg-gray-50 border-t border-gray-200 flex-shrink-0">
              <button
                onClick={() => {
                  setShowForm(false);
                  resetForm();
                }}
                className="flex-1 px-4 py-2.5 bg-gray-100 text-gray-700 rounded-xl hover:bg-gray-200 transition-all active:scale-95 text-sm font-semibold"
              >
                Batal
              </button>
              <button
                onClick={requestSave}
                disabled={!isFormValid || isSaving}
                className={`flex-1 px-4 py-2.5 rounded-xl transition-all active:scale-95 text-sm font-semibold ${
                  isFormValid && !isSaving ? "bg-[#1e4070] hover:bg-[#2a5294] text-white" : "bg-gray-300 text-gray-500 cursor-not-allowed"
                }`}
              >
                {isSaving ? "Menyimpan..." : editItem ? "Ubah" : "Simpan"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Camera Overlay (atau modal error kamera native) */}
      {(showCameraOverlay || cameraError) && (
        <div className="fixed inset-0 bg-black/80 z-[60] flex flex-col items-center justify-center p-4">
          {cameraError ? (
            <div className="bg-white rounded-2xl p-6 max-w-[320px] w-full text-center">
              <p className="text-sm text-red-600 mb-4">{cameraError}</p>
              <button
                type="button"
                onClick={handleCloseCamera}
                className="px-4 py-2 bg-[#1e4070] text-white rounded-xl text-sm font-semibold"
              >
                Tutup
              </button>
            </div>
          ) : (
            <>
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="max-w-full max-h-[70vh] object-contain rounded-xl bg-black"
              />
              <div className="flex gap-3 mt-4">
                <button
                  type="button"
                  onClick={handleCloseCamera}
                  className="px-4 py-2.5 bg-gray-500 hover:bg-gray-600 text-white rounded-xl text-sm font-semibold"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleCapturePhoto}
                  className="px-4 py-2.5 bg-[var(--brand-orange-500)] hover:bg-[var(--brand-orange-600)] text-white rounded-xl text-sm font-semibold flex items-center gap-2"
                >
                  <Camera size={18} />
                  Ambil Foto
                </button>
              </div>
            </>
          )}
        </div>
      )}

      <CrudActionDialog
        open={!!deleteItem}
        onOpenChange={(open) => {
          if (!open) setDeleteItem(null);
        }}
        variant="delete-confirm"
        title="Hapus Data Kunjungan"
        description="Apakah Anda yakin ingin menghapus data kunjungan ini? Tindakan ini tidak dapat dibatalkan."
        onConfirm={executeDelete}
        loading={isSaving}
      />

      <CrudActionDialog
        open={showSaveConfirmDialog}
        onOpenChange={setShowSaveConfirmDialog}
        variant={editItem ? "update-confirm" : "create-confirm"}
        title={editItem ? "Ubah Data Kunjungan" : "Simpan Data Kunjungan"}
        confirmLabel={editItem ? "Ubah" : "Simpan"}
        description={
          <>
            Apakah Anda yakin ingin{" "}
            {editItem ? "menyimpan perubahan" : "menyimpan"} data kunjungan
            untuk nomor anggota{" "}
            <span className="font-semibold text-[#1e4070]">
              {formNoAnggota}
            </span>
            ?
          </>
        }
        onConfirm={executeSave}
        loading={isSaving}
      />

      <CrudActionDialog
        open={showSaveSuccessDialog}
        onOpenChange={setShowSaveSuccessDialog}
        variant="success"
        title="Berhasil Disimpan"
        description="Data kunjungan telah berhasil disimpan."
        onConfirm={() => setShowSaveSuccessDialog(false)}
      />

      <CrudActionDialog
        open={showDeleteSuccessDialog}
        onOpenChange={setShowDeleteSuccessDialog}
        variant="success"
        title="Berhasil Dihapus"
        description="Data kunjungan telah berhasil dihapus."
        onConfirm={() => setShowDeleteSuccessDialog(false)}
      />

      {/* Image preview modal */}
      {showImagePreview && (
        <div
          className="fixed inset-0 bg-black/60 z-[70] flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              closeImagePreview();
            }
          }}
        >
          <div className="w-full max-w-[420px] bg-white rounded-2xl shadow-2xl overflow-hidden">
            <div className="px-4 py-3 border-b border-gray-200 flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#1e4070]">Preview Bukti Kunjungan</h3>
              <button
                type="button"
                onClick={closeImagePreview}
                className="p-1 rounded-md hover:bg-gray-100 transition-colors"
              >
                <X size={16} className="text-gray-600" />
              </button>
            </div>
            <div className="p-4 bg-gray-50">
              {previewImageUrl ? (
                <img
                  src={previewImageUrl}
                  alt="Bukti Kunjungan"
                  className="w-full max-h-[70vh] object-contain rounded-lg bg-white"
                  onError={() => {
                    const nextIndex = previewCandidateIndex + 1;
                    if (nextIndex < previewCandidates.length) {
                      setPreviewCandidateIndex(nextIndex);
                      setPreviewImageUrl(previewCandidates[nextIndex] ?? null);
                      setPreviewLoadError(null);
                      return;
                    }
                    setPreviewLoadError("Gagal memuat gambar. Path/URL kemungkinan tidak valid.");
                  }}
                />
              ) : (
                <div className="py-12 text-center text-sm text-gray-600">
                  {previewLoadError ? "Gagal memuat gambar." : "Menyiapkan gambar..."}
                </div>
              )}
              {previewLoadError && (
                <div className="mt-3 p-2 rounded-md bg-red-50 border border-red-200">
                  <p className="text-xs font-semibold text-red-700">{previewLoadError}</p>
                  <p className="mt-1 text-[11px] break-all text-red-600">
                    URL: {previewImageUrl ?? "-"}
                  </p>
                </div>
              )}
            </div>
            <div className="px-4 pb-4">
              <button
                type="button"
                onClick={closeImagePreview}
                className="w-full px-4 py-2.5 bg-[#1e4070] hover:bg-[#2a5294] text-white rounded-xl text-sm font-semibold"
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
