import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowLeft, Pencil, X } from "lucide-react";
import { toast } from "sonner";
import {
  getAdminTargetRealisasiDetail,
  putAdminTargetsForKelompok,
  type TargetRealisasiFieldDto,
  type TargetRealisasiKelompokDetailDto,
  type TargetRealisasiSummaryDto,
} from "../../services/targetRealisasiService";
import {
  currentYearMonth,
  formatPeriodLabelFromTglTgt,
  lastDayOfMonth,
  parseYearMonthFromTglTgt,
} from "../lib/target/targetPeriod";
import { formatApiErrorMessage } from "../../lib/apiResource";
import {
  TargetRealisasiFieldCatalog,
  TargetRealisasiFieldTableTitles,
  type TargetRealisasiFieldKey,
} from "../constants/targetRealisasiFields";
import {
  fieldTitle,
  formatFieldCell,
  getField,
  statusLabel,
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

interface TargetRealisasiAdminDetailScreenProps {
  summaryRow: TargetRealisasiSummaryDto;
  onBack: () => void;
  onUpdated: (row: TargetRealisasiSummaryDto) => void;
}

export function TargetRealisasiAdminDetailScreen({
  summaryRow,
  onBack,
  onUpdated,
}: TargetRealisasiAdminDetailScreenProps) {
  const [detail, setDetail] = useState<TargetRealisasiKelompokDetailDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [editOpen, setEditOpen] = useState(false);
  const [formDraft, setFormDraft] = useState<Record<string, string>>(blankTargetForm);
  const initialPeriod =
    summaryRow.period_year != null && summaryRow.period_month != null
      ? { year: summaryRow.period_year, month: summaryRow.period_month }
      : parseYearMonthFromTglTgt(summaryRow.tgl_tgt) ?? currentYearMonth();
  const [periodYear, setPeriodYear] = useState(initialPeriod.year);
  const [periodMonth, setPeriodMonth] = useState(initialPeriod.month);
  const tglTgtInput = useMemo(
    () => lastDayOfMonth(periodYear, periodMonth),
    [periodYear, periodMonth]
  );
  const [loadingForm, setLoadingForm] = useState(false);
  const [saving, setSaving] = useState(false);

  const idKel = summaryRow.id_kel?.trim() ?? "";

  const load = useCallback(async () => {
    if (!idKel) return;
    try {
      setLoading(true);
      const tgl =
        summaryRow.tgl_tgt?.trim() ||
        lastDayOfMonth(initialPeriod.year, initialPeriod.month);
      const data = await getAdminTargetRealisasiDetail(idKel, tgl);
      setDetail(data);
      const p =
        data.period_year != null && data.period_month != null
          ? { year: data.period_year, month: data.period_month }
          : parseYearMonthFromTglTgt(data.tgl_tgt) ?? currentYearMonth();
      setPeriodYear(p.year);
      setPeriodMonth(p.month);
    } catch (e: unknown) {
      toast.error(formatApiErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [idKel]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!editOpen || !idKel) return;
    let cancelled = false;
    void (async () => {
      setLoadingForm(true);
      try {
        const d = await getAdminTargetRealisasiDetail(idKel, tglTgtInput);
        if (cancelled) return;
        setFormDraft(draftFromFields(d.fields));
      } catch (e: unknown) {
        if (!cancelled) toast.error(formatApiErrorMessage(e));
      } finally {
        if (!cancelled) setLoadingForm(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [editOpen, idKel, tglTgtInput]);

  const orderedFields = useMemo(() => {
    const list = detail?.fields ?? [];
    const byKey = new Map(list.map((f) => [f.key, f]));
    return TargetRealisasiFieldCatalog.map((key) => byKey.get(key)).filter(
      (f): f is TargetRealisasiFieldDto => f != null
    );
  }, [detail?.fields]);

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

  const handleSave = async () => {
    const payload: Record<string, number> = {};
    let hasAny = false;
    for (const key of TargetRealisasiFieldCatalog) {
      const raw = (formDraft[key] ?? "").trim();
      if (raw === "") continue;
      const n = Number(raw);
      if (!Number.isFinite(n) || n < 0) {
        toast.error(`Nilai tidak valid untuk ${fieldTitle(key)}.`);
        return;
      }
      payload[key] = n;
      hasAny = true;
    }
    if (!hasAny) {
      toast.error("Isi minimal satu field target.");
      return;
    }
    try {
      setSaving(true);
      const updated = await putAdminTargetsForKelompok(idKel, payload, tglTgtInput);
      const next = detailToSummary(updated);
      setDetail(updated);
      onUpdated(next);
      toast.success("Target kelompok disimpan.");
      setEditOpen(false);
    } catch (e: unknown) {
      toast.error(formatApiErrorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  const nama = detail?.nama_kelompok || summaryRow.nama_kelompok || idKel;

  return (
    <div className="flex-1 overflow-y-auto bg-gradient-to-b from-gray-50 to-white relative">
      <div className="app-brand-screen-header shadow-md">
        <HeaderDecor />
        <div className="px-4 relative z-10 w-full">
          <div className="flex items-center justify-center h-14">
            <button
              type="button"
              onClick={onBack}
              className="absolute left-4 w-10 h-10 flex items-center justify-center transition-colors active:scale-95"
            >
              <ArrowLeft size={24} className="text-[#1e4070]" strokeWidth={2.5} />
            </button>
            <h1 className="text-lg font-bold text-[#1e4070] text-center px-12 leading-tight">
              Detail Target & Realisasi
            </h1>
          </div>
        </div>
      </div>

      <div className="px-4 pb-6">
        <div className="mb-3 rounded-xl border border-amber-100 bg-amber-50/50 px-3 py-2.5">
          <p className="text-sm font-bold text-[#1e4070] leading-snug">{nama}</p>
          <p className="mt-0.5 text-[11px] text-gray-600 tabular-nums">ID: {idKel}</p>
          <p className="mt-1 text-[11px] text-gray-600">
            Periode: {formatPeriodLabelFromTglTgt(detail?.tgl_tgt ?? summaryRow.tgl_tgt)}
            {detail?.tgl_baris_target ? (
              <> · Baris target: {formatPeriodLabelFromTglTgt(detail.tgl_baris_target)}</>
            ) : null}
          </p>
          <p className="mt-0.5 text-[11px] text-gray-600">
            Jumlah anggota: {detail?.jumlah_anggota ?? summaryRow.jumlah_anggota ?? "—"}
          </p>
        </div>

        <div className="mb-3 flex justify-end">
          <button
            type="button"
            onClick={() => {
              setFormDraft(draftFromFields(detail?.fields));
              setEditOpen(true);
            }}
            disabled={loading || !detail}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#274B7A] px-3 py-2 text-xs font-medium text-white disabled:opacity-50"
          >
            <Pencil size={14} strokeWidth={2.5} />
            Ubah target
          </button>
        </div>

        <div className="bg-white rounded-2xl shadow-md border border-gray-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs min-w-[28rem]">
              <thead className="bg-gradient-to-r from-amber-50 to-amber-100 border-b border-amber-200">
                <tr>
                  {["Nama", "Target", "Realisasi", "%", "Status"].map((col) => (
                    <th
                      key={col}
                      className="px-3 py-2 text-left text-xs font-bold text-[#1e4070] whitespace-nowrap"
                    >
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={5} className="px-3 py-8 text-center text-sm text-gray-500">
                      Memuat…
                    </td>
                  </tr>
                ) : orderedFields.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-3 py-8 text-center text-sm text-gray-500">
                      Tidak ada data.
                    </td>
                  </tr>
                ) : (
                  orderedFields.map((row) => {
                    const key = row.key as TargetRealisasiFieldKey;
                    const isJlh = key === "JLH_AGT_BR";
                    const title = TargetRealisasiFieldTableTitles[key] ?? row.label ?? key;
                    return (
                      <tr key={row.key} className="border-b border-gray-100">
                        <td className="px-3 py-3 text-gray-800 font-medium">{title}</td>
                        <td className="px-3 py-3 text-gray-800 tabular-nums whitespace-nowrap">
                          {formatFieldCell(key, row.target ?? null)}
                        </td>
                        <td className="px-3 py-3 text-emerald-900 tabular-nums whitespace-nowrap">
                          {formatFieldCell(key, row.realisasi)}
                        </td>
                        <td className="px-3 py-3 text-gray-700 tabular-nums text-center">
                          {isJlh
                            ? "—"
                            : row.persentase != null && Number.isFinite(row.persentase)
                              ? `${row.persentase}%`
                              : "—"}
                        </td>
                        <td className="px-3 py-3 text-gray-700 whitespace-nowrap">
                          {isJlh ? "—" : statusLabel(row.status ?? "no_target")}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {editOpen ? (
        <EditTargetModal
          idKel={idKel}
          nama={nama}
          periodYear={periodYear}
          periodMonth={periodMonth}
          onPeriodChange={(y, m) => {
            setPeriodYear(y);
            setPeriodMonth(m);
          }}
          periodLabel={formatPeriodLabelFromTglTgt(tglTgtInput)}
          formDraft={formDraft}
          onDraftChange={setFormDraft}
          fieldsForHint={detail?.fields}
          loadingForm={loadingForm}
          saving={saving}
          saveEnabled={hasValidTargetPayload && !loadingForm && !saving}
          onClose={() => setEditOpen(false)}
          onSave={() => void handleSave()}
        />
      ) : null}
    </div>
  );
}

function HeaderDecor() {
  return (
    <>
      <div
        className="absolute top-0 right-0 w-32 h-32 rounded-full opacity-20 -translate-y-16 translate-x-16"
        style={{ backgroundColor: "var(--brand-orange-300)" }}
      />
      <div
        className="absolute bottom-0 left-0 w-24 h-24 rounded-full opacity-10 translate-y-12 -translate-x-12"
        style={{ backgroundColor: "var(--brand-orange-600)" }}
      />
    </>
  );
}

function motionlessDecor() {
  return <HeaderDecor />;
}

function motionlessDecorA() {
  return (
    <motionlessDecorAInner />
  );
}

function motionlessDecorAInner() {
  return (
    <motionlessDecorAEl />
  );
}

function motionlessDecorAEl() {
  return (
    <div
      className="absolute top-0 right-0 w-32 h-32 rounded-full opacity-20 -translate-y-16 translate-x-16"
      style={{ backgroundColor: "var(--brand-orange-300)" }}
    />
  );
}

function motionlessEditBtn({
  loading,
  hasDetail,
  onEdit,
}: {
  loading: boolean;
  hasDetail: boolean;
  onEdit: () => void;
}) {
  return (
    <div className="mb-3 flex justify-end">
      <button
        type="button"
        onClick={onEdit}
        disabled={loading || !hasDetail}
        className="inline-flex items-center gap-1.5 rounded-xl bg-[#274B7A] px-3 py-2 text-xs font-medium text-white disabled:opacity-50"
      >
        <Pencil size={14} strokeWidth={2.5} />
        Ubah target
      </button>
    </div>
  );
}

function motionlessContent({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}

function EditTargetModal({
  idKel,
  nama,
  periodYear,
  periodMonth,
  onPeriodChange,
  periodLabel,
  formDraft,
  onDraftChange,
  fieldsForHint,
  loadingForm,
  saving,
  saveEnabled,
  onClose,
  onSave,
}: {
  idKel: string;
  nama: string;
  periodYear: number;
  periodMonth: number;
  onPeriodChange: (year: number, month: number) => void;
  periodLabel: string;
  formDraft: Record<string, string>;
  onDraftChange: (d: Record<string, string>) => void;
  fieldsForHint: TargetRealisasiFieldDto[] | undefined;
  loadingForm: boolean;
  saving: boolean;
  saveEnabled: boolean;
  onClose: () => void;
  onSave: () => void;
}) {
  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center sm:items-center bg-black/35 p-0 sm:p-4">
      <button type="button" className="absolute inset-0 cursor-default" aria-label="Tutup" onClick={onClose} />
      <div className="relative z-[1] w-full max-w-lg max-h-[88vh] overflow-hidden rounded-t-2xl sm:rounded-2xl bg-white shadow-xl flex flex-col">
        <div className="flex items-center justify-between gap-2 border-b border-gray-100 px-4 py-3 shrink-0">
          <div className="min-w-0">
            <p className="text-xs text-gray-500 truncate">{idKel}</p>
            <p className="font-bold text-[#1e4070] truncate">{nama}</p>
          </div>
          <button type="button" onClick={onClose} className="shrink-0 p-2 rounded-lg hover:bg-gray-100">
            <X size={22} className="text-gray-600" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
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
                  onPeriodChange(periodYear, m);
                }}
              />
              <input
                type="number"
                className="flex-1 rounded-xl border border-gray-200 px-3 py-2.5 text-sm"
                value={String(periodYear)}
                onChange={(e) => {
                  const y = Number(e.target.value) || currentYearMonth().year;
                  onPeriodChange(y, periodMonth);
                }}
              />
            </div>
            <p className="mt-1 text-[10px] text-gray-500">Akhir bulan: {periodLabel}</p>
          </div>
          {loadingForm ? (
            <div className="rounded-lg bg-amber-50/95 px-3 py-2 text-center text-xs text-amber-900">
              Memuat…
            </div>
          ) : null}
          <div className="relative max-h-[50vh] space-y-3 overflow-y-auto pr-1">
            {TargetRealisasiFieldCatalog.map((key: TargetRealisasiFieldKey) => {
              const rVal = getField(fieldsForHint, key)?.realisasi;
              return (
                <TargetFormField
                  key={key}
                  fieldKey={key}
                  realisasi={formatFieldCell(key, rVal ?? null)}
                  value={formDraft[key] ?? ""}
                  onChange={(v) => onDraftChange({ ...formDraft, [key]: v })}
                />
              );
            })}
          </div>
        </div>
        <div className="flex gap-2 border-t border-gray-100 p-4 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-xl border border-gray-300 py-2.5 text-sm font-medium text-gray-800"
          >
            Batal
          </button>
          <button
            type="button"
            disabled={!saveEnabled}
            onClick={onSave}
            className="flex-1 rounded-xl bg-[#1e4070] py-2.5 text-sm font-medium text-white disabled:opacity-50"
          >
            {saving ? "Menyimpan…" : "Simpan"}
          </button>
        </div>
      </div>
    </div>
  );
}

function TargetFormField({
  fieldKey,
  realisasi,
  value,
  onChange,
}: {
  fieldKey: TargetRealisasiFieldKey;
  realisasi: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div>
      <label className="mb-0.5 block text-sm font-medium text-gray-900">
        {TargetRealisasiFieldTableTitles[fieldKey]}
      </label>
      <p className="mb-1 text-xs text-gray-500">Realisasi: {realisasi}</p>
      <input
        type="number"
        min={0}
        step={fieldKey === "JLH_AGT_BR" ? 1 : "any"}
        className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/50"
        placeholder="Target"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}
