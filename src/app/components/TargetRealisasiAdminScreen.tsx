import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { TargetRealisasiAdminDetailScreen } from "./TargetRealisasiAdminDetailScreen";
import { ArrowLeft, FileSpreadsheet, FileText, Plus, Search, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "./ui/button";
import { ItemsPerPageDropdown } from "./ui/ItemsPerPageDropdown";
import {
  exportTargetRealisasiExcel,
  exportTargetRealisasiPdf,
  getAdminTargetRealisasiDetail,
  getAdminTargetRealisasiSummary,
  putAdminTargetsForKelompok,
  type TargetRealisasiFieldDto,
  type TargetRealisasiKelompokDetailDto,
  type TargetRealisasiSummaryDto,
} from "../../services/targetRealisasiService";
import { getKelSahList, type KelSahItem } from "../../services/kelSahService";
import { formatApiErrorMessage } from "../../lib/apiResource";
import { saveBackendExportBlob } from "../../services/exportService";
import {
  TargetRealisasiFieldCatalog,
  TargetRealisasiFieldTableTitles,
  type TargetRealisasiFieldKey,
} from "../constants/targetRealisasiFields";
import {
  currentYearMonth,
  defaultTargetPeriodTglTgt,
  formatPeriodLabelFromTglTgt,
  lastDayOfMonth,
  parseYearMonthFromTglTgt,
  rowPeriodKey,
} from "../lib/target/targetPeriod";
import {
  fieldTitle,
  formatFieldCell,
  formatJlhCompact,
  getField,
  toDateInputValue,
} from "../lib/target/targetRealisasiFormat";

function blankTargetForm(): Record<string, string> {
  const o: Record<string, string> = {};
  for (const key of TargetRealisasiFieldCatalog) {
    o[key] = "";
  }
  return o;
}

function draftFromFields(fields: TargetRealisasiFieldDto[] | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  for (const key of TargetRealisasiFieldCatalog) {
    const f = getField(fields, key);
    const t = f?.target;
    if (t != null && String(t).trim() !== "") {
      out[key] =
        key === "JLH_AGT_BR"
          ? String(Math.round(Number(t)))
          : String(Math.round(Number(String(t).replace(/,/g, ""))));
    } else {
      out[key] = "";
    }
  }
  return out;
}

function detailToSummary(d: TargetRealisasiKelompokDetailDto): TargetRealisasiSummaryDto {
  return {
    id_kel: d.id_kel,
    nama_kelompok: d.nama_kelompok,
    tgl_tgt: d.tgl_tgt,
    period_year: d.period_year,
    period_month: d.period_month,
    tgl_baris_target: d.tgl_baris_target,
    jumlah_anggota: d.jumlah_anggota,
    has_target: (d.fields ?? []).some(
      (f) => f.target != null && String(f.target).trim() !== ""
    ),
    fields: Array.isArray(d.fields) ? d.fields : [],
    nominal_target: d.nominal_target,
    total_realisasi: d.total_realisasi,
    persentase_pencapaian: d.persentase_pencapaian,
    status_target: d.status_target,
  };
}

function rowMatchesSearch(row: TargetRealisasiSummaryDto, q: string): boolean {
  const s = q.trim().toLowerCase();
  if (!s) return true;
  const nama = (row.nama_kelompok ?? "").toLowerCase();
  const id = (row.id_kel ?? "").toLowerCase();
  if (nama.includes(s) || id.includes(s)) return true;
  const periode = formatPeriodLabelFromTglTgt(row.tgl_tgt).toLowerCase();
  if (periode.includes(s)) return true;
  for (const f of row.fields ?? []) {
    const blob = `${f?.target ?? ""} ${f?.realisasi ?? ""} ${f?.persentase ?? ""}`.toLowerCase();
    if (blob.includes(s)) return true;
  }
  const jlh = formatJlhCompact(getField(row.fields, "JLH_AGT_BR")).toLowerCase();
  if (jlh.includes(s)) return true;
  return false;
}

/** Hindari kirim "ID – nama" ke API (Firebird ID_KEL max 12 karakter). */
function kelSearchQueryForApi(input: string): string {
  const t = input.trim();
  const m = t.match(/^(\S+)\s+[–\-]\s+/);
  return m ? m[1] : t;
}

interface TargetRealisasiAdminScreenProps {
  onBack: () => void;
}

export function TargetRealisasiAdminScreen({ onBack }: TargetRealisasiAdminScreenProps) {
  const [rows, setRows] = useState<TargetRealisasiSummaryDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(20);
  const [isExporting, setIsExporting] = useState(false);
  const [detailRow, setDetailRow] = useState<TargetRealisasiSummaryDto | null>(null);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [kelForm, setKelForm] = useState({ kelId: "", kelLabel: "" });
  const [kelSearchInput, setKelSearchInput] = useState("");
  const [kelOptions, setKelOptions] = useState<KelSahItem[]>([]);
  const [kelSearchLoading, setKelSearchLoading] = useState(false);
  const [kelListOpen, setKelListOpen] = useState(false);
  const [detailForModal, setDetailForModal] = useState<TargetRealisasiKelompokDetailDto | null>(
    null
  );
  const [loadingDetailForModal, setLoadingDetailForModal] = useState(false);
  const [formDraft, setFormDraft] = useState<Record<string, string>>(blankTargetForm);
  const initPeriod = currentYearMonth();
  const [periodYear, setPeriodYear] = useState(initPeriod.year);
  const [periodMonth, setPeriodMonth] = useState(initPeriod.month);
  const tglTgtInput = useMemo(
    () => lastDayOfMonth(periodYear, periodMonth),
    [periodYear, periodMonth]
  );
  const [saving, setSaving] = useState(false);
  const kelSearchDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getAdminTargetRealisasiSummary();
      setRows(data);
    } catch (e: unknown) {
      setError(formatApiErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const createKelId = kelForm.kelId.trim();
  const activeDetailKelId = createModalOpen ? createKelId : "";

  useEffect(() => {
    if (!createModalOpen) return;
    if (kelForm.kelId.trim()) {
      setKelOptions([]);
      setKelSearchLoading(false);
      return;
    }
    const q = kelSearchQueryForApi(kelSearchInput);
    if (kelSearchDebounceRef.current) clearTimeout(kelSearchDebounceRef.current);
    if (q.length < 3) {
      setKelOptions([]);
      setKelSearchLoading(false);
      return;
    }
    kelSearchDebounceRef.current = setTimeout(() => {
      void (async () => {
        setKelSearchLoading(true);
        try {
          const res = await getKelSahList({ page: 1, per_page: 30, search: q });
          setKelOptions(res.items);
        } catch (e: unknown) {
          toast.error(formatApiErrorMessage(e));
          setKelOptions([]);
        } finally {
          setKelSearchLoading(false);
        }
      })();
    }, 320);
    return () => {
      if (kelSearchDebounceRef.current) clearTimeout(kelSearchDebounceRef.current);
    };
  }, [createModalOpen, kelSearchInput, kelForm.kelId]);

  useEffect(() => {
    if (!activeDetailKelId || !createModalOpen) {
      setDetailForModal(null);
      return;
    }
    let cancelled = false;
    void (async () => {
      setLoadingDetailForModal(true);
      try {
        const d = await getAdminTargetRealisasiDetail(activeDetailKelId, tglTgtInput);
        if (cancelled) return;
        setDetailForModal(d);
        setFormDraft(draftFromFields(d.fields));
      } catch (e: unknown) {
        if (cancelled) return;
        toast.error(formatApiErrorMessage(e));
        setDetailForModal(null);
        setFormDraft(blankTargetForm());
      } finally {
        if (!cancelled) setLoadingDetailForModal(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [activeDetailKelId, tglTgtInput, createModalOpen, createKelId]);

  const sorted = useMemo(
    () => [...rows].sort((a, b) => a.nama_kelompok.localeCompare(b.nama_kelompok)),
    [rows]
  );

  const filtered = useMemo(
    () => sorted.filter((r) => rowMatchesSearch(r, search)),
    [sorted, search]
  );

  const lastPage = Math.max(1, Math.ceil(filtered.length / itemsPerPage) || 1);

  const pageItems = useMemo(() => {
    const start = (page - 1) * itemsPerPage;
    return filtered.slice(start, start + itemsPerPage);
  }, [filtered, page, itemsPerPage]);

  useEffect(() => {
    if (page > lastPage) setPage(lastPage);
  }, [page, lastPage]);

  const openCreateModal = () => {
    setCreateModalOpen(true);
    setKelForm({ kelId: "", kelLabel: "" });
    setKelSearchInput("");
    setKelOptions([]);
    setKelListOpen(false);
    setDetailForModal(null);
    setFormDraft(blankTargetForm());
    const cur = currentYearMonth();
    setPeriodYear(cur.year);
    setPeriodMonth(cur.month);
  };

  const closeCreateModal = () => {
    setCreateModalOpen(false);
    setKelForm({ kelId: "", kelLabel: "" });
    setKelSearchInput("");
    setKelOptions([]);
    setKelListOpen(false);
    setDetailForModal(null);
    setFormDraft(blankTargetForm());
    setSaving(false);
  };

  const pickKelompok = (item: KelSahItem) => {
    setKelForm({
      kelId: item.idKelompok,
      kelLabel: item.namaKelompok ?? "",
    });
    const label = item.namaKelompok?.trim()
      ? `${item.idKelompok} – ${item.namaKelompok}`
      : item.idKelompok;
    setKelSearchInput(label);
    setKelListOpen(false);
  };

  const buildPayloadFromDraft = (): Record<string, number> | null => {
    const payload: Record<string, number> = {};
    let hasAny = false;
    for (const key of TargetRealisasiFieldCatalog) {
      const raw = (formDraft[key] ?? "").trim();
      if (raw === "") continue;
      const n = Number(raw);
      if (!Number.isFinite(n) || n < 0) {
        toast.error(`Nilai tidak valid untuk ${fieldTitle(key)}.`);
        return null;
      }
      payload[key] = n;
      hasAny = true;
    }
    if (!hasAny) {
      toast.error("Isi minimal satu field target.");
      return null;
    }
    return payload;
  };

  const handleSaveCreate = async () => {
    const id = kelForm.kelId.trim();
    if (!id) {
      toast.error("Pilih kelompok terlebih dahulu.");
      return;
    }
    const payload = buildPayloadFromDraft();
    if (!payload) return;
    try {
      setSaving(true);
      const detail = await putAdminTargetsForKelompok(id, payload, tglTgtInput);
      const next = detailToSummary(detail);
      setRows((prev) => {
        const i = prev.findIndex((x) => x.id_kel === next.id_kel);
        if (i >= 0) {
          const copy = [...prev];
          copy[i] = next;
          return copy;
        }
        return [...prev, next].sort((a, b) =>
          a.nama_kelompok.localeCompare(b.nama_kelompok)
        );
      });
      toast.success("Target kelompok disimpan.");
      closeCreateModal();
      await load();
    } catch (e: unknown) {
      toast.error(formatApiErrorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  const hasValidTargetPayload = useMemo(
    () =>
      TargetRealisasiFieldCatalog.some((key) => {
        const raw = formDraft[key]?.trim() ?? "";
        if (raw === "") return false;
        const n = Number(raw);
        return Number.isFinite(n) && n >= 0;
      }),
    [formDraft]
  );

  const createSaveEnabled =
    createModalOpen &&
    createKelId !== "" &&
    !loadingDetailForModal &&
    !saving &&
    hasValidTargetPayload;

  const fieldsForRealisasiHint = detailForModal?.fields;
  const showTargetFormLoading = createModalOpen && createKelId !== "" && loadingDetailForModal;

  if (detailRow) {
    return (
      <TargetRealisasiAdminDetailScreen
        summaryRow={detailRow}
        onBack={() => setDetailRow(null)}
        onUpdated={(next) => {
          setRows((prev) => prev.map((x) => (x.id_kel === next.id_kel ? next : x)));
          setDetailRow(next);
        }}
      />
    );
  }

  return (
    <div className="flex-1 overflow-y-auto bg-gradient-to-b from-gray-50 to-white relative">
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
            <h1 className="text-2xl font-bold text-[#1e4070] text-center">
              Target & Realisasi
            </h1>
          </div>
        </div>
      </div>

      <div className="px-4 pt-4 pb-3">
        <div className="flex items-center justify-between gap-2">
          <Button
            type="button"
            onClick={openCreateModal}
            className="flex items-center gap-1.5 px-3 py-1.5 h-9 bg-[#1e4070] hover:bg-[#2a5294] text-white rounded-xl text-sm transition-all active:scale-95"
          >
            <Plus size={16} strokeWidth={2.5} />
            <span className="font-medium">Isi target</span>
          </Button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={async () => {
                if (rows.length === 0) {
                  toast.error("Tidak ada data untuk diexport");
                  return;
                }
                setIsExporting(true);
                try {
                  const { blob, filename } = await exportTargetRealisasiPdf();
                  await saveBackendExportBlob(blob, filename, "application/pdf");
                  toast.success("PDF berhasil diunduh.");
                } catch (err: unknown) {
                  const msg =
                    err instanceof Error ? err.message : "Gagal export PDF.";
                  toast.error(msg);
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
              type="button"
              onClick={async () => {
                if (rows.length === 0) {
                  toast.error("Tidak ada data untuk diexport");
                  return;
                }
                setIsExporting(true);
                try {
                  const { blob, filename } = await exportTargetRealisasiExcel();
                  await saveBackendExportBlob(
                    blob,
                    filename,
                    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                  );
                  toast.success("Excel berhasil diunduh.");
                } catch (err: unknown) {
                  const msg =
                    err instanceof Error ? err.message : "Gagal export Excel.";
                  toast.error(msg);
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
      </div>

      <div className="px-4 pb-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
          <input
            type="text"
            placeholder="Cari data realisasi dan target"
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            className="w-full pl-10 pr-4 py-2.5 bg-white rounded-xl border border-gray-200 text-sm text-gray-700 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500 shadow-sm"
          />
        </div>
      </div>

      {error && !loading && filtered.length > 0 && (
        <div className="px-4 pb-2">
          <p className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-xl px-3 py-2">
            {error}
          </p>
        </div>
      )}

      <div className="px-4 pb-6">
        <div className="bg-white rounded-2xl shadow-md border border-gray-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-gradient-to-r from-amber-50 to-amber-100 border-b border-amber-200">
                <tr>
                  {["Kelompok", "Tanggal / periode target", TargetRealisasiFieldTableTitles.JLH_AGT_BR, "Aksi"].map((col) => (
                    <th key={col} className="px-3 py-2 text-left text-xs font-bold text-[#1e4070] whitespace-nowrap">{col}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={4} className="px-3 py-8 text-center text-sm text-gray-500">Memuat…</td></tr>
                ) : pageItems.length === 0 ? (
                  <tr><td colSpan={4} className="px-3 py-8 text-center text-sm text-gray-500">{error || (filtered.length === 0 && search.trim() ? `Tidak ada data yang cocok dengan "${search.trim()}".` : "Tidak ada data target & realisasi.")}</td></tr>
                ) : pageItems.map((row) => {
                  const jlh = getField(row.fields, "JLH_AGT_BR");
                  return (
                    <tr key={rowPeriodKey(row)} className="border-b border-gray-100">
                      <td className="px-3 py-3 text-gray-800">
                        <div className="font-medium text-[#1e4070]">{row.nama_kelompok || "—"}</div>
                        <div className="mt-0.5 text-[11px] text-gray-600 tabular-nums">{row.id_kel}</div>
                      </td>
                      <td className="px-3 py-3 text-gray-800">
                        <div>{formatPeriodLabelFromTglTgt(row.tgl_tgt)}</div>
                        {row.tgl_baris_target ? (
                          <div className="mt-0.5 text-[10px] text-amber-900/90">
                            Baris target: {formatPeriodLabelFromTglTgt(row.tgl_baris_target)}
                          </div>
                        ) : null}
                      </td>
                      <td className="px-3 py-3 text-center text-gray-800 tabular-nums">{formatJlhCompact(jlh)}</td>
                      <td className="px-3 py-3">
                        <button type="button" onClick={() => setDetailRow(row)} className="px-3 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 rounded-lg hover:bg-emerald-100 active:scale-95">Detail</button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {filtered.length === 0 && (
            <div className="py-12 text-center px-4">
              <p className="text-sm text-gray-500">
                {loading
                  ? "Memuat data…"
                  : error ||
                    "Tidak ada data yang cocok. Sesuaikan pencarian atau pastikan kelompok ada di tabel target dan realisasi."}
              </p>
            </div>
          )}
        </div>

        {filtered.length > 0 && (
          <div className="mt-4">
            <div className="flex items-center justify-center px-4 py-3 border border-gray-100 rounded-xl bg-white">
              <div className="flex flex-col items-center gap-2.5">
                <div className="flex items-center gap-1.5">
                  <ItemsPerPageDropdown
                    id="target-realisasi-page-size"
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
                    type="button"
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
                    <span className="text-[var(--brand-orange-500)]">
                      {Math.min(page, lastPage)}
                    </span>
                    <span className="text-[#ccc] mx-1">/</span>
                    <span className="text-[#1e4d7b]">{lastPage}</span>
                  </div>
                  <button
                    type="button"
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
                <p className="text-[11px] text-gray-400">
                  Menampilkan {pageItems.length} dari {filtered.length} baris
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {createModalOpen ? (
        <div className="fixed inset-0 z-[100] flex items-end justify-center sm:items-center bg-black/35 p-0 sm:p-4">
          <button
            type="button"
            className="absolute inset-0 cursor-default"
            aria-label="Tutup"
            onClick={closeCreateModal}
          />
          <div className="relative z-[1] w-full max-w-lg max-h-[88vh] overflow-hidden rounded-t-2xl sm:rounded-2xl bg-white shadow-xl flex flex-col">
            <div className="flex items-center justify-between gap-2 border-b border-gray-100 px-4 py-3 shrink-0">
              <div className="min-w-0">
                {createModalOpen ? (
                  <>
                    <p className="font-bold text-[#1e4070]">Target per kelompok</p>
                    <p className="text-xs text-gray-500">Tambah target kelompok baru</p>
                  </>
                ) : null}
              </div>
              <button
                type="button"
                onClick={closeCreateModal}
                className="shrink-0 p-2 rounded-lg hover:bg-gray-100"
              >
                <X size={22} className="text-gray-600" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
              {createModalOpen ? (
                <div className="relative">
                  <label className="text-xs font-medium text-gray-700">Kelompok</label>
                  <input
                    type="text"
                    autoComplete="off"
                    className="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/50"
                    placeholder="Minimal 3 karakter — ID atau nama kelompok"
                    value={kelSearchInput}
                    onChange={(e) => {
                      const v = e.target.value;
                      setKelSearchInput(v);
                      if (kelForm.kelId) {
                        setKelForm({ kelId: "", kelLabel: "" });
                        setFormDraft(blankTargetForm());
                      }
                      setKelListOpen(true);
                    }}
                    onFocus={() => setKelListOpen(true)}
                  />
                  {kelSearchLoading ? (
                    <p className="mt-1 text-[11px] text-gray-400">Mencari…</p>
                  ) : null}
                  {kelListOpen && kelSearchInput.trim().length >= 3 && kelOptions.length > 0 ? (
                    <ul className="absolute left-0 right-0 z-20 mt-1 max-h-48 overflow-y-auto rounded-xl border border-gray-200 bg-white py-1 shadow-lg">
                      {kelOptions.map((item) => (
                        <li key={item.id}>
                          <button
                            type="button"
                            className="w-full px-3 py-2.5 text-left text-sm text-gray-800 hover:bg-amber-50 active:bg-amber-100"
                            onClick={() => pickKelompok(item)}
                          >
                            <span className="font-medium tabular-nums">{item.idKelompok}</span>
                            {item.namaKelompok ? (
                              <span className="text-gray-600"> – {item.namaKelompok}</span>
                            ) : null}
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                  {kelListOpen &&
                  kelSearchInput.trim().length >= 3 &&
                  !kelSearchLoading &&
                  kelOptions.length === 0 ? (
                    <p className="mt-1 text-[11px] text-gray-400">Tidak ada kelompok.</p>
                  ) : null}
                </div>
              ) : null}

              <div>
                <label className="text-xs font-medium text-gray-900">Periode target (bulan & tahun)</label>
                <div className="mt-1 flex gap-2">
                  <input
                    type="number"
                    min={1}
                    max={12}
                    className="flex-1 rounded-xl border border-gray-200 px-3 py-2.5 text-sm"
                    value={String(periodMonth)}
                    onChange={(e) => {
                      const m = Math.min(12, Math.max(1, Number(e.target.value) || 1));
                      setPeriodMonth(m);
                    }}
                  />
                  <input
                    type="number"
                    className="flex-1 rounded-xl border border-gray-200 px-3 py-2.5 text-sm"
                    value={String(periodYear)}
                    onChange={(e) => {
                      const y = Number(e.target.value) || currentYearMonth().year;
                      setPeriodYear(y);
                    }}
                  />
                </div>
                <p className="mt-1 text-[10px] text-gray-500">
                  Akhir bulan: {formatPeriodLabelFromTglTgt(tglTgtInput)}
                </p>
              </div>

              {showTargetFormLoading ? (
                <div className="rounded-lg bg-amber-50/95 px-3 py-2 text-center text-xs text-amber-900">
                  Memuat…
                </div>
              ) : null}

              <div className="relative max-h-[50vh] space-y-3 overflow-y-auto pr-1">
                {TargetRealisasiFieldCatalog.map((key: TargetRealisasiFieldKey) => {
                  const showRealisasiRow = createKelId !== "";
                  const rVal = getField(fieldsForRealisasiHint, key)?.realisasi;
                  return (
                    <div key={key}>
                      <label className="mb-0.5 block text-sm font-medium text-gray-900">
                        {TargetRealisasiFieldTableTitles[key]}
                      </label>
                      <p className="mb-1 text-xs text-gray-500">
                        Realisasi:{" "}
                        {!showRealisasiRow ? "—" : formatFieldCell(key, rVal ?? null)}
                      </p>
                      <input
                        type="number"
                        min={0}
                        step={key === "JLH_AGT_BR" ? 1 : "any"}
                        className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/50"
                        placeholder="Target"
                        value={formDraft[key] ?? ""}
                        onChange={(e) =>
                          setFormDraft((d) => ({ ...d, [key]: e.target.value }))
                        }
                      />
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="flex gap-2 border-t border-gray-100 p-4 shrink-0">
              <button
                type="button"
                onClick={closeCreateModal}
                className="flex-1 rounded-xl border border-gray-300 py-2.5 text-sm font-medium text-gray-800"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={!createSaveEnabled}
                onClick={() => void handleSaveCreate()}
                className="flex-1 rounded-xl bg-[#1e4070] py-2.5 text-sm font-medium text-white disabled:opacity-50"
              >
                {saving ? "Menyimpan…" : "Simpan"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
