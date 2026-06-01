import { useEffect, useState } from "react";
import { ArrowLeft, FileSpreadsheet, FileText } from "lucide-react";
import { Button } from "./ui/button";
import { ItemsPerPageDropdown } from "./ui/ItemsPerPageDropdown";
import {
  getDataTrsList,
  DataTrsItem,
  exportDataTrsExcel,
  exportDataTrsPdf,
} from "../../services/dataTrsService";
import { formatApiErrorMessage } from "../../lib/apiResource";
import { saveBackendExportBlob } from "../../services/exportService";
import { toast } from "sonner";
import { useDebouncedValue } from "../../hooks/useDebouncedValue";

interface DataTrsScreenProps {
  onBack: () => void;
}

export function DataTrsScreen({ onBack }: DataTrsScreenProps) {
  const [items, setItems] = useState<DataTrsItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(20);
  const [lastPage, setLastPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const debouncedSearch = useDebouncedValue(searchQuery);
  const [isExporting, setIsExporting] = useState(false);

  const loadData = async (targetPage = page) => {
    try {
      setLoading(true);
      setError(null);

      const res = await getDataTrsList({
        page: targetPage,
        per_page: itemsPerPage,
        search: debouncedSearch.trim() || undefined,
      });

      setItems(res.items);
      setLastPage(res.meta?.last_page ?? 1);
      setTotalItems(res.meta?.total ?? res.items.length);
    } catch (e: unknown) {
      setError(formatApiErrorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, [page, debouncedSearch, itemsPerPage]);

  return (
    <div className="flex-1 overflow-y-auto bg-gradient-to-b from-gray-50 to-white relative">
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
              Data Transaksi
            </h1>
          </div>
        </div>
      </div>

      <div className="px-4 pt-4 pb-3">
        <div className="flex items-center gap-2 mb-1.5">
          <div className="flex-1 min-w-0">
            <input
              type="text"
              placeholder="Cari data transaksi"
              value={searchQuery}
              onChange={(e) => {
                setPage(1);
                setSearchQuery(e.target.value);
              }}
              className="w-full px-4 py-2.5 bg-white rounded-xl border border-gray-200 text-sm text-gray-700 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500 shadow-sm"
            />
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <Button
              onClick={async () => {
                if (items.length === 0) {
                  toast.error("Tidak ada data untuk diexport");
                  return;
                }
                setIsExporting(true);
                try {
                  const { blob, filename } = await exportDataTrsPdf({
                    search: debouncedSearch.trim() || undefined,
                  });
                  await saveBackendExportBlob(blob, filename, "application/pdf");
                } catch (error: any) {
                  toast.error(error?.message || "Gagal export PDF Data Transaksi.");
                } finally {
                  setIsExporting(false);
                }
              }}
              disabled={isExporting}
              className="w-9 h-9 p-0 flex items-center justify-center bg-red-500 hover:bg-red-600 text-white rounded-xl transition-all active:scale-95 disabled:opacity-60 disabled:cursor-not-allowed"
              title="Export PDF data yang Anda input"
            >
              <FileText size={16} strokeWidth={2.5} />
            </Button>
            <Button
              onClick={async () => {
                if (items.length === 0) {
                  toast.error("Tidak ada data untuk diexport");
                  return;
                }
                setIsExporting(true);
                try {
                  const { blob, filename } = await exportDataTrsExcel({
                    search: debouncedSearch.trim() || undefined,
                  });
                  await saveBackendExportBlob(
                    blob,
                    filename,
                    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                  );
                } catch (error: any) {
                  toast.error(error?.message || "Gagal export Excel Data Transaksi.");
                } finally {
                  setIsExporting(false);
                }
              }}
              disabled={isExporting}
              className="w-9 h-9 p-0 flex items-center justify-center bg-green-600 hover:bg-green-700 text-white rounded-xl transition-all active:scale-95 disabled:opacity-60 disabled:cursor-not-allowed"
              title="Export Excel data yang Anda input"
            >
              <FileSpreadsheet size={16} strokeWidth={2.5} />
            </Button>
          </div>
        </div>
      </div>

      {error && !loading && items.length > 0 && (
        <div className="px-4 pb-2">
          <p className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-xl px-3 py-2">
            {error}
          </p>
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
                    Nomor Anggota
                  </th>
                  <th className="px-3 py-2 text-left text-xs font-bold text-[#1e4070]">
                    Tanggal Laporan
                  </th>
                  <th className="px-3 py-2 text-left text-xs font-bold text-[#1e4070]">
                    Saldo Pokok
                  </th>
                  <th className="px-3 py-2 text-left text-xs font-bold text-[#1e4070]">
                    Saldo Wajib
                  </th>
                  <th className="px-3 py-2 text-left text-xs font-bold text-[#1e4070]">
                    Pinjaman
                  </th>
                  <th className="px-3 py-2 text-left text-xs font-bold text-[#1e4070]">
                    Bunga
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
                      {item.noAnggota}
                    </td>
                    <td className="px-3 py-3 text-xs text-gray-700">
                      {item.tanggalLaporan}
                    </td>
                    <td className="px-3 py-3 text-xs text-gray-700">
                      {item.saldoPokok}
                    </td>
                    <td className="px-3 py-3 text-xs text-gray-700">
                      {item.saldoWajib}
                    </td>
                    <td className="px-3 py-3 text-xs text-gray-700">
                      {item.pinjaman}
                    </td>
                    <td className="px-3 py-3 text-xs text-gray-700">
                      {item.bunga}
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
                  ? "Memuat data transaksi..."
                  : error || "Tidak ada data transaksi ditemukan"}
              </p>
            </div>
          )}
        </div>

        <div className="mt-4">
          <div className="flex items-center justify-center px-4 py-3 border border-gray-100 rounded-xl bg-white">
            <div className="flex flex-col items-center gap-2.5">
              <div className="flex items-center gap-1.5">
                <ItemsPerPageDropdown
                  id="data-trs-page-size"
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
    </div>
  );
}

