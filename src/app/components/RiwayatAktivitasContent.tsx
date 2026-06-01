import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  History,
  Filter,
  Database,
  Plus,
  Edit2,
  Trash2,
  Check,
  X,
  ChevronLeft,
  ChevronRight,
  Search,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import * as activityLogService from "../../services/activityLogService";
import { ItemsPerPageDropdown } from "./ui/ItemsPerPageDropdown";
import { useDebouncedValue } from "../../hooks/useDebouncedValue";

type ActivityStatus = "sukses" | "gagal";
type ActivityType = "tambah" | "ubah" | "hapus";
type FilterOption = "semua" | "sukses" | "gagal";
type SortOption = "terbaru" | "terlama";
type ActivityFilter = "semua" | "tambah" | "ubah" | "hapus";
type TimeFilter = "semua" | "hari-ini" | "minggu-ini" | "bulan-ini";

export interface Activity {
  id: string;
  title: string;
  code: string;
  category: string;
  type: ActivityType;
  status: ActivityStatus;
  time: string;
  daysAgo: number;
  detailData?: Record<string, string>;
  oldData?: Record<string, string>;
  timestamp?: string;
}

function getActivityIcon(type: ActivityType) {
  switch (type) {
    case "tambah": return <Plus className="w-4 h-4" />;
    case "ubah": return <Edit2 className="w-4 h-4" />;
    case "hapus": return <Trash2 className="w-4 h-4" />;
  }
}

function getActivityTypeText(type: ActivityType) {
  switch (type) {
    case "tambah": return "Tambah";
    case "ubah": return "Ubah";
    case "hapus": return "Hapus";
  }
}

/** Tanggal saja (tanpa jam), locale Indonesia */
function formatActivityDateOnly(d: Date): string {
  return d.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function formatDateYmd(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function resolveDateFrom(timeFilter: TimeFilter): string | undefined {
  const now = new Date();
  if (timeFilter === "hari-ini") {
    return formatDateYmd(now);
  }
  if (timeFilter === "minggu-ini") {
    const d = new Date(now);
    d.setDate(d.getDate() - 7);
    return formatDateYmd(d);
  }
  if (timeFilter === "bulan-ini") {
    const d = new Date(now);
    d.setDate(d.getDate() - 30);
    return formatDateYmd(d);
  }
  return undefined;
}

function resolveStatusFilter(activeFilter: FilterOption): string | undefined {
  if (activeFilter === "sukses") return "success";
  if (activeFilter === "gagal") return "failed";
  return undefined;
}

function resolveActionTypeFilter(activityFilter: ActivityFilter): string | undefined {
  if (activityFilter === "tambah") return "create";
  if (activityFilter === "ubah") return "update";
  if (activityFilter === "hapus") return "delete";
  return undefined;
}

export function RiwayatAktivitasContent() {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeFilter, setActiveFilter] = useState<FilterOption>("semua");
  const [showFilterDialog, setShowFilterDialog] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>("terbaru");
  const [activityFilter, setActivityFilter] = useState<ActivityFilter>("semua");
  const [timeFilter, setTimeFilter] = useState<TimeFilter>("semua");
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(5);
  const [lastPage, setLastPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState("");
  const debouncedSearch = useDebouncedValue(searchQuery);
  const [selectedActivity, setSelectedActivity] = useState<Activity | null>(null);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        setLoading(true);
        setError(null);
        const response = await activityLogService.getActivityLogs({
          page: currentPage,
          per_page: itemsPerPage,
          search: debouncedSearch.trim() || undefined,
          status: resolveStatusFilter(activeFilter),
          action_type: resolveActionTypeFilter(activityFilter),
          date_from: resolveDateFrom(timeFilter),
        });

        const now = new Date();
        const mapped: Activity[] = (response.data || []).map((log) => {
          const createdAt = log.created_at ? new Date(log.created_at) : null;
          const diffMs = createdAt ? now.getTime() - createdAt.getTime() : 0;
          const daysAgo = createdAt ? Math.floor(diffMs / (1000 * 60 * 60 * 24)) : 0;

          const actionType = (log.action_type || "").toLowerCase();
          let type: ActivityType = "tambah";
          if (actionType.includes("update") || actionType.includes("ubah")) {
            type = "ubah";
          } else if (actionType.includes("delete") || actionType.includes("hapus")) {
            type = "hapus";
          }

          const status: ActivityStatus =
            (log.status || "").toLowerCase() === "success" ? "sukses" : "gagal";

          const title = log.description || "Aktivitas";
          const category = log.resource_type || "Aktivitas";
          const code = String(log.resource_id ?? log.id);

          const detailData: Record<string, string> = {};
          const newData = (log.new_data || {}) as Record<string, unknown>;
          Object.entries(newData).forEach(([key, value]) => {
            detailData[key.toUpperCase()] =
              typeof value === "string" ? value : JSON.stringify(value);
          });

          const oldData: Record<string, string> | undefined =
            log.old_data && Object.keys(log.old_data as any).length > 0
              ? Object.entries(log.old_data as Record<string, unknown>).reduce(
                  (acc, [key, value]) => {
                    acc[key.toUpperCase()] =
                      typeof value === "string" ? value : JSON.stringify(value);
                    return acc;
                  },
                  {} as Record<string, string>
                )
              : undefined;

          return {
            id: String(log.id),
            title,
            code,
            category,
            type,
            status,
            time: createdAt ? formatActivityDateOnly(createdAt) : "",
            daysAgo,
            detailData: Object.keys(detailData).length > 0 ? detailData : undefined,
            oldData,
            timestamp: createdAt ? formatActivityDateOnly(createdAt) : undefined,
          };
        });

        if (!cancelled) {
          setActivities(mapped);
          setLastPage(response.meta?.last_page ?? 1);
        }
      } catch (err: unknown) {
        if (!cancelled) {
          const body = err as { body?: { message?: string } };
          setError(
            body?.body?.message ||
              "Gagal memuat riwayat aktivitas. Silakan coba lagi."
          );
          setActivities([]);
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
  }, [
    currentPage,
    itemsPerPage,
    debouncedSearch,
    activeFilter,
    activityFilter,
    timeFilter,
  ]);

  const handleActivitySelect = (activity: Activity) => {
    setSelectedActivity(activity);
    document.body.style.overflow = "hidden";
  };

  const handleActivityClose = () => {
    setSelectedActivity(null);
    document.body.style.overflow = "auto";
  };

  const applyFilters = () => {
    setShowFilterDialog(false);
    setCurrentPage(1);
  };

  const handleItemsPerPageChange = (newItemsPerPage: number) => {
    setItemsPerPage(newItemsPerPage);
    setCurrentPage(1);
  };

  const sortedActivities = [...activities].sort((a, b) =>
    sortBy === "terbaru" ? a.daysAgo - b.daysAgo : b.daysAgo - a.daysAgo
  );

  const totalPages = lastPage;
  const paginatedActivities = sortedActivities;

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="flex flex-col flex-1 min-h-0">
      {/* Filter Cepat - dari design Riwayat Aktivitas Page */}
      <div className="bg-white px-4 py-3 flex-shrink-0">
        <div className="flex items-center gap-2">
          <div className="flex gap-2 flex-1 overflow-x-auto scrollbar-hide">
            <button
              onClick={() => {
                setActiveFilter("semua");
                setCurrentPage(1);
              }}
              className={`px-4 py-1.5 rounded-full text-[13px] whitespace-nowrap transition-all ${
                activeFilter === "semua" ? "bg-[var(--brand-orange-500)] text-white" : "bg-[#f0f0f0] text-[#666]"
              }`}
            >
              Semua
            </button>
            <button
              onClick={() => {
                setActiveFilter("sukses");
                setCurrentPage(1);
              }}
              className={`px-4 py-1.5 rounded-full text-[13px] whitespace-nowrap transition-all ${
                activeFilter === "sukses" ? "bg-[#4caf50] text-white" : "bg-[#f0f0f0] text-[#666]"
              }`}
            >
              Sukses
            </button>
            <button
              onClick={() => {
                setActiveFilter("gagal");
                setCurrentPage(1);
              }}
              className={`px-4 py-1.5 rounded-full text-[13px] whitespace-nowrap transition-all ${
                activeFilter === "gagal" ? "bg-[#f44336] text-white" : "bg-[#f0f0f0] text-[#666]"
              }`}
            >
              Gagal
            </button>
          </div>
          <button
            onClick={() => setShowFilterDialog(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-[#333] text-white rounded-lg text-[13px] flex-shrink-0"
          >
            <Filter className="w-3.5 h-3.5" />
            <span>Filter</span>
          </button>
        </div>
      </div>

      <div className="px-4 pb-3 flex-shrink-0">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
          <input
            type="text"
            placeholder="Cari riwayat aktivitas"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full pl-10 pr-4 py-2.5 bg-white rounded-xl border border-gray-200 text-sm text-gray-700 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500 shadow-sm"
          />
        </div>
      </div>

      {/* Daftar Riwayat - card list dari design */}
      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-2.5">
        {loading ? (
          <div className="text-center py-16 text-[#999]">
            <History className="w-12 h-12 mx-auto mb-3 opacity-40" />
            <p className="text-[14px]">Memuat riwayat aktivitas...</p>
          </div>
        ) : sortedActivities.length === 0 ? (
          <div className="text-center py-16 text-[#999]">
            <History className="w-12 h-12 mx-auto mb-3 opacity-40" />
            <p className="text-[14px]">
              {error ? error : "Tidak ada aktivitas yang sesuai"}
            </p>
          </div>
        ) : (
          paginatedActivities.map((activity) => (
            <motion.div
              key={activity.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-lg border border-[#e0e0e0] p-3 cursor-pointer hover:border-[var(--brand-orange-500)] hover:shadow-md transition-all"
              onClick={() => handleActivitySelect(activity)}
            >
              <div className="flex gap-2.5">
                <div
                  className={`flex-shrink-0 w-9 h-9 rounded-lg flex items-center justify-center ${
                    activity.type === "tambah" ? "bg-[#e3f2fd] text-[#2196f3]" :
                    activity.type === "ubah" ? "bg-[#fff3e0] text-[#ff9800]" :
                    "bg-[#ffebee] text-[#f44336]"
                  }`}
                >
                  {getActivityIcon(activity.type)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2 mb-1.5">
                    <div className="min-w-0 flex-1">
                      <h3 className="text-[#333] text-[14px] mb-0.5 break-words leading-snug">
                        {activity.title}
                      </h3>
                      <p className="text-[#666] text-[13px] break-all">{activity.code}</p>
                    </div>
                    <span className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] whitespace-nowrap ${
                      activity.status === "sukses" ? "bg-[#e8f5e9] text-[#4caf50]" : "bg-[#ffebee] text-[#f44336]"
                    }`}>
                      {activity.status === "sukses" ? <Check className="w-2.5 h-2.5" /> : <X className="w-2.5 h-2.5" />}
                      {activity.status.toUpperCase()}
                    </span>
                  </div>
                  <div className="flex items-start justify-between gap-2 text-[11px] text-[#999]">
                    <div className="flex min-w-0 flex-1 items-start gap-1.5">
                      <Database className="w-3 h-3 mt-0.5 shrink-0" />
                      <span className="min-w-0 break-words">
                        {activity.category} • {getActivityTypeText(activity.type)}
                      </span>
                    </div>
                    <span>{activity.time}</span>
                  </div>
                </div>
                <div className="flex-shrink-0 self-center">
                  <ChevronRight className="w-4 h-4 text-[#ccc]" />
                </div>
              </div>
            </motion.div>
          ))
        )}
      </div>

      {/* Pagination - dari design */}
      {sortedActivities.length > 0 && (
        <div className="px-4 py-4 flex-shrink-0 border-t border-gray-100">
          <div className="flex flex-col items-center gap-2.5">
            <div className="flex items-center gap-1.5">
              <ItemsPerPageDropdown
                id="riwayat-page-size"
                value={itemsPerPage}
                onChange={handleItemsPerPageChange}
              />
              <span className="text-[11px] text-[#999]">/ halaman</span>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => handlePageChange(currentPage - 1)}
                disabled={currentPage === 1}
                className={`w-7 h-7 rounded-md flex items-center justify-center transition-all ${
                  currentPage === 1 ? "bg-[#f5f5f5] text-[#ccc] cursor-not-allowed" : "bg-[#1e4d7b] text-white hover:bg-[#163a5f] active:scale-95"
                }`}
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <div className="text-[14px] font-medium">
                <span className="text-[var(--brand-orange-500)]">{currentPage}</span>
                <span className="text-[#ccc] mx-1">/</span>
                <span className="text-[#1e4d7b]">{totalPages}</span>
              </div>
              <button
                onClick={() => handlePageChange(currentPage + 1)}
                disabled={currentPage === totalPages}
                className={`w-7 h-7 rounded-md flex items-center justify-center transition-all ${
                  currentPage === totalPages ? "bg-[#f5f5f5] text-[#ccc] cursor-not-allowed" : "bg-[#1e4d7b] text-white hover:bg-[#163a5f] active:scale-95"
                }`}
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Detail Activity Modal — portal ke body supaya tidak terpotong / ngaco oleh parent overflow */}
      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {selectedActivity && (
              <>
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={handleActivityClose}
                  className="fixed inset-0 z-[120] bg-black/50"
                />
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.2 }}
                  className="fixed left-1/2 top-1/2 z-[130] flex max-h-[min(70vh,calc(100dvh-2rem))] w-[min(calc(100vw-2rem),340px)] max-w-[340px] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
                >
              <button
                onClick={handleActivityClose}
                className="absolute top-4 right-4 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-[#f5f5f5] transition-colors hover:bg-[#e0e0e0]"
              >
                <X className="w-4 h-4 text-[#666]" />
              </button>
              <div className="min-w-0 overflow-y-auto px-5 py-5">
                <div className="flex justify-center mb-4">
                  <span className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-[13px] font-medium ${
                    selectedActivity.status === "sukses" ? "bg-[#e8f5e9] text-[#4caf50]" : "bg-[#ffebee] text-[#f44336]"
                  }`}>
                    {selectedActivity.status === "sukses" ? <Check className="w-4 h-4" /> : <X className="w-4 h-4" />}
                    {selectedActivity.status.toUpperCase()}
                  </span>
                </div>
                <div className="mb-5 text-center">
                  <h2 className="mb-1 px-1 text-[18px] leading-snug text-[#1e4d7b] break-words">
                    {selectedActivity.title}
                  </h2>
                  <p className="px-1 text-[16px] text-[var(--brand-orange-500)] break-all">
                    {selectedActivity.code}
                  </p>
                </div>
                <div className="mx-auto mb-3.5 w-[90%] min-w-0">
                  <div className="rounded-xl bg-[#f8f8f8] px-3.5 py-3">
                    <div className="space-y-1.5">
                      <div className="flex items-start gap-2 text-[13px]">
                        <span className="w-[80px] shrink-0 text-[#666]">Resource</span>
                        <span className="text-[#666]">:</span>
                        <span className="min-w-0 flex-1 break-words font-medium text-[#333]">
                          {selectedActivity.category}
                        </span>
                      </div>
                      <div className="flex items-start gap-2 text-[13px]">
                        <span className="w-[80px] shrink-0 text-[#666]">Action</span>
                        <span className="text-[#666]">:</span>
                        <span className="min-w-0 flex-1 break-words font-medium text-[#333]">
                          {getActivityTypeText(selectedActivity.type)}
                        </span>
                      </div>
                      <div className="flex items-start gap-2 text-[13px]">
                        <span className="w-[80px] shrink-0 text-[#666]">Tanggal</span>
                        <span className="text-[#666]">:</span>
                        <span className="min-w-0 flex-1 break-words font-medium text-[#333]">
                          {selectedActivity.timestamp || selectedActivity.time}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
                {selectedActivity.type === "ubah" && selectedActivity.oldData && selectedActivity.detailData ? (
                  <div className="mx-auto w-[90%] space-y-3.5">
                    <div>
                      <h3 className="text-[14px] text-[#1e4d7b] mb-2 font-medium">Data Sebelum Perubahan</h3>
                      <div className="bg-[#fff3e0] rounded-xl px-3.5 py-3 border border-[#ffe0b2]">
                        <div className="space-y-1.5">
                          {Object.entries(selectedActivity.oldData).map(([key, value]) => (
                            <div key={key} className="flex items-start gap-1 text-[12px]">
                              <span className="min-w-[100px] shrink-0 font-medium text-[#e65100]">
                                {key}
                              </span>
                              <span className="min-w-0 flex-1 break-all text-[#666]">: {value}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                    <div>
                      <h3 className="text-[14px] text-[#1e4d7b] mb-2 font-medium">Data Sesudah Perubahan</h3>
                      <div className="bg-[#e8f5e9] rounded-xl px-3.5 py-3 border border-[#c8e6c9]">
                        <div className="space-y-1.5">
                          {Object.entries(selectedActivity.detailData).map(([key, value]) => {
                            const oldValue = selectedActivity.oldData?.[key];
                            const isChanged = oldValue !== value;
                            return (
                              <div key={key} className="flex items-start gap-1 text-[12px]">
                                <span
                                  className={`min-w-[100px] shrink-0 font-medium ${isChanged ? "text-[#2e7d32]" : "text-[#43a047]"}`}
                                >
                                  {key}
                                </span>
                                <span
                                  className={`min-w-0 flex-1 break-all ${isChanged ? "font-medium text-[#2e7d32]" : "text-[#666]"}`}
                                >
                                  : {value}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>
                ) : selectedActivity.detailData ? (
                  <div className="mx-auto w-[90%] min-w-0">
                    <h3 className="mb-2 text-[14px] font-medium text-[#1e4d7b]">
                      {selectedActivity.type === "hapus" ? "Data yang Dihapus" : "Data Baru"}
                    </h3>
                    <div className="rounded-xl bg-[#f0f4f8] px-3.5 py-3">
                      <div className="space-y-1.5">
                        {Object.entries(selectedActivity.detailData).map(([key, value]) => (
                          <div key={key} className="flex items-start gap-1 text-[12px]">
                            <span className="min-w-[100px] shrink-0 font-medium text-[#1e4d7b]">
                              {key}
                            </span>
                            <span className="min-w-0 flex-1 break-all text-[#666]">: {value}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ) : null}
              </div>
            </motion.div>
              </>
            )}
          </AnimatePresence>,
          document.body
        )}

      {/* Popup Filter & Urutkan - dari design */}
      <AnimatePresence>
        {showFilterDialog && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/50 z-40"
              onClick={() => setShowFilterDialog(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[76%] max-w-[310px] max-h-[70vh] z-50 flex flex-col"
            >
              <div className="bg-white rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[70vh]">
                <div className="flex items-center justify-between px-4 py-3.5 bg-[var(--brand-orange-500)] flex-shrink-0">
                  <h2 className="text-[16px] text-[#1e4d7b] font-semibold">Filter & Urutkan</h2>
                  <button onClick={() => setShowFilterDialog(false)} className="w-8 h-8 flex items-center justify-center hover:bg-white/20 rounded-lg transition-colors">
                    <X className="w-5 h-5 text-[#1e4d7b] stroke-[2.5]" />
                  </button>
                </div>
                <div className="px-4 py-3.5 space-y-3.5 overflow-y-auto flex-1">
                  <div>
                    <h3 className="text-[13px] text-[#1e4d7b] mb-2 font-medium">Urutkan</h3>
                    <div className="grid grid-cols-2 gap-2.5">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input type="radio" name="sort" value="terbaru" checked={sortBy === "terbaru"} onChange={(e) => setSortBy(e.target.value as SortOption)} className="w-4 h-4 text-[#1e4d7b] focus:ring-[#1e4d7b]" />
                        <span className="text-[13px] text-[#333]">Terbaru</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input type="radio" name="sort" value="terlama" checked={sortBy === "terlama"} onChange={(e) => setSortBy(e.target.value as SortOption)} className="w-4 h-4 text-[#1e4d7b] focus:ring-[#1e4d7b]" />
                        <span className="text-[13px] text-[#333]">Terlama</span>
                      </label>
                    </div>
                  </div>
                  <div>
                    <h3 className="text-[13px] text-[#1e4d7b] mb-2 font-medium">Aktivitas</h3>
                    <div className="grid grid-cols-2 gap-2.5">
                      {(["semua", "tambah", "ubah", "hapus"] as const).map((val) => (
                        <label key={val} className="flex items-center gap-2 cursor-pointer">
                          <input type="radio" name="activity" value={val} checked={activityFilter === val} onChange={(e) => setActivityFilter(e.target.value as ActivityFilter)} className="w-4 h-4 text-[#1e4d7b] focus:ring-[#1e4d7b]" />
                          <span className="text-[13px] text-[#333]">{val === "semua" ? "Semua" : val === "tambah" ? "Tambah" : val === "ubah" ? "Ubah" : "Hapus"}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                  <div>
                    <h3 className="text-[13px] text-[#1e4d7b] mb-2 font-medium">Waktu</h3>
                    <div className="grid grid-cols-2 gap-2.5">
                      {(["semua", "hari-ini", "minggu-ini", "bulan-ini"] as const).map((val) => (
                        <label key={val} className="flex items-center gap-2 cursor-pointer">
                          <input type="radio" name="time" value={val} checked={timeFilter === val} onChange={(e) => setTimeFilter(e.target.value as TimeFilter)} className="w-4 h-4 text-[#1e4d7b] focus:ring-[#1e4d7b]" />
                          <span className="text-[13px] text-[#333]">{val === "semua" ? "Semua" : val === "hari-ini" ? "Hari ini" : val === "minggu-ini" ? "Minggu ini" : "Bulan ini"}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="px-4 py-3 flex gap-2.5 border-t border-[#e0e0e0] flex-shrink-0">
                  <button onClick={() => setShowFilterDialog(false)} className="flex-1 py-2.5 bg-[#e0e0e0] text-[#666] text-[14px] rounded-lg hover:bg-[#d0d0d0] transition-all font-medium">Batal</button>
                  <button onClick={applyFilters} className="flex-1 py-2.5 bg-[#1e4d7b] text-white text-[14px] rounded-lg hover:bg-[#163a5f] transition-all font-medium">Terapkan</button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
