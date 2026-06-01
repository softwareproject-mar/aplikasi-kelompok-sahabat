import { useState } from "react";
import { ChevronDown } from "lucide-react";

export interface StatusOption {
  value: string;
  label: string;
}

/** Opsi status standar (API: A / B / N) — dipakai di form LO, AO, Ketua KS, Sekretaris KS, Kelompok. */
export const DEFAULT_STATUS_OPTIONS: StatusOption[] = [
  { value: "A", label: "Aktif" },
  { value: "B", label: "Blokir" },
  { value: "N", label: "Non Aktif" },
];

const DEFAULT_LABEL_CLASS =
  "block text-sm font-semibold text-[#1e4070] mb-2";

const TRIGGER_CLASS =
  "flex w-full items-center justify-between px-4 py-2.5 text-left text-sm text-gray-700 bg-white rounded-xl border border-gray-200 transition-shadow focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500";

const PANEL_CLASS =
  "absolute left-0 right-0 top-full z-[90] mt-1 bg-white border border-amber-100 rounded-xl shadow-lg ring-1 ring-black/[0.04] max-h-52 overflow-y-auto";

const ROW_BASE =
  "w-full px-4 py-2.5 text-left text-sm text-gray-800 transition-colors border-b border-gray-50 last:border-b-0 hover:bg-amber-50/90";

export interface StatusDropdownFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  /** Untuk mengaitkan label & aksesibilitas */
  id?: string;
  options?: StatusOption[];
  /** Override gaya label (mis. form Kelompok pakai text-xs) */
  labelClassName?: string;
}

export function StatusDropdownField({
  label,
  value,
  onChange,
  id,
  options = DEFAULT_STATUS_OPTIONS,
  labelClassName = DEFAULT_LABEL_CLASS,
}: StatusDropdownFieldProps) {
  const [open, setOpen] = useState(false);
  const triggerId = id ?? "status-dropdown-trigger";
  const listId = id ? `${id}-listbox` : "status-dropdown-listbox";

  const displayLabel =
    options.find((o) => o.value === value)?.label ?? value;

  return (
    <div>
      <label className={labelClassName} htmlFor={triggerId}>
        {label}
      </label>
      <div className="relative">
        <button
          type="button"
          id={triggerId}
          className={TRIGGER_CLASS}
          aria-expanded={open}
          aria-haspopup="listbox"
          aria-controls={listId}
          onClick={() => setOpen((o) => !o)}
          onBlur={() => {
            window.setTimeout(() => setOpen(false), 180);
          }}
        >
          <span>{displayLabel}</span>
          <ChevronDown
            className={`h-4 w-4 shrink-0 text-gray-500 transition-transform ${open ? "rotate-180" : ""}`}
            aria-hidden
          />
        </button>
        {open ? (
          <div id={listId} role="listbox" className={PANEL_CLASS}>
            {options.map((option) => (
              <button
                key={option.value}
                type="button"
                role="option"
                aria-selected={value === option.value}
                className={`${ROW_BASE} ${
                  value === option.value ? "bg-amber-50/90 font-medium" : ""
                }`}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  onChange(option.value);
                  setOpen(false);
                }}
              >
                {option.label}
              </button>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}
