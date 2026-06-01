import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, RefreshCw } from "lucide-react";
import { getTargetRealisasiMe, type TargetRealisasiSummaryDto } from "../../services/targetRealisasiService";
import { formatApiErrorMessage } from "../../lib/apiResource";
import { TargetRealisasiSetoranFieldCatalog } from "../constants/targetRealisasiFields";
import type { TargetRealisasiFieldKey } from "../constants/targetRealisasiFields";
import { formatPeriodLabelFromTglTgt } from "../lib/target/targetPeriod";
import {
  fieldTitle,
  formatFieldCell,
  formatJlhCompact,
  getField,
  statusLabel,
} from "../lib/target/targetRealisasiFormat";

interface TargetRealisasiMemberScreenProps {
  onBack: () => void;
}

export function TargetRealisasiMemberScreen({ onBack }: TargetRealisasiMemberScreenProps) {
  const [row, setRow] = useState<TargetRealisasiSummaryDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getTargetRealisasiMe();
      setRow(data);
    } catch (e: unknown) {
      setError(formatApiErrorMessage(e));
      setRow(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const jlh = getField(row?.fields, "JLH_AGT_BR");

  return (
    <div className="flex-1 overflow-y-auto bg-gradient-to-b from-gray-50 to-white pb-6">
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
            <button
              type="button"
              onClick={() => void load()}
              className="absolute right-4 w-10 h-10 flex items-center justify-center text-[#1e4070] active:scale-95"
              title="Refresh"
            >
              <RefreshCw size={20} className={loading ? "animate-spin" : ""} />
            </button>
          </div>
        </div>
      </div>

      <div className="px-4 py-4">
        {loading && (
          <p className="text-center text-sm text-gray-600">Memuat…</p>
        )}
        {error && !loading && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            {error}
          </div>
        )}
        {!loading && !error && row && (
          <div className="space-y-3">
            <div className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm">
              <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
                Kelompok
              </p>
              <p className="text-lg font-bold text-[#1e4070]">{row.nama_kelompok || "—"}</p>
              <p className="text-xs text-gray-500">{row.id_kel}</p>
              <p className="text-xs text-gray-500 mt-2">
                Periode:{" "}
                <span className="font-medium text-gray-800">
                  {formatPeriodLabelFromTglTgt(row.tgl_tgt)}
                </span>
              </p>
              {row.tgl_baris_target ? (
                <p className="text-xs text-amber-800 mt-1">
                  Sumber nilai target: {formatPeriodLabelFromTglTgt(row.tgl_baris_target)}
                </p>
              ) : null}
              <div className="mt-3 grid grid-cols-2 gap-2">
                <div className="rounded-xl bg-gray-50 p-3">
                  <p className="text-gray-500 text-xs">Jumlah anggota</p>
                  <p className="font-semibold text-gray-900">{row.jumlah_anggota}</p>
                </div>
                <div className="rounded-xl bg-gray-50 p-3">
                  <p className="text-gray-500 text-xs">Status (Simp. Pokok)</p>
                  <p className="font-semibold text-gray-900">
                    {statusLabel(row.status_target)}
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-amber-100 bg-amber-50/50 p-4 shadow-sm">
              <p className="text-xs font-semibold text-amber-900 mb-1">
                {fieldTitle("JLH_AGT_BR")}
              </p>
              <p className="text-sm text-gray-800">
                Target / realisasi:{" "}
                <span className="font-bold">{formatJlhCompact(jlh)}</span>
              </p>
            </div>

            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide px-1">
              Delapan setoran (target · realisasi · %)
            </p>
            {TargetRealisasiSetoranFieldCatalog.map((key: TargetRealisasiFieldKey) => {
              const f = getField(row.fields, key);
              const pct =
                f?.persentase != null && Number.isFinite(f.persentase)
                  ? `${f.persentase}%`
                  : "—";
              return (
                <div
                  key={key}
                  className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm"
                >
                  <p className="text-sm font-bold text-[#1e4070] mb-2">{fieldTitle(key)}</p>
                  <div className="grid grid-cols-3 gap-2 text-center text-xs">
                    <div>
                      <p className="text-gray-500">Target</p>
                      <p className="font-semibold text-gray-900">
                        {formatFieldCell(key, f?.target ?? null)}
                      </p>
                    </div>
                    <div>
                      <p className="text-gray-500">Realisasi</p>
                      <p className="font-semibold text-emerald-800">
                        {formatFieldCell(key, f?.realisasi)}
                      </p>
                    </div>
                    <div>
                      <p className="text-gray-500">%</p>
                      <p className="font-semibold text-gray-900">{pct}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
