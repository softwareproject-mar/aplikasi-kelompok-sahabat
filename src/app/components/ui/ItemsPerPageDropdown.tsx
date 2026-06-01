import { useState } from "react";
import { ChevronDown } from "lucide-react";

export const DEFAULT_PAGE_SIZES: number[] = [5, 10, 15, 20];

const TRIGGER_CLASS =
  "flex min-w-[2.75rem] items-center justify-between gap-1 rounded-xl border border-gray-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-[#333] shadow-sm transition-shadow focus:outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-500";

/** Buka ke atas: di area bawah layar (pagination) opsi tak terpotong oleh card / bottom nav */
const PANEL_CLASS =
  "absolute left-0 bottom-full z-[200] mb-1 min-w-full max-h-48 overflow-y-auto bg-white border border-amber-100 rounded-xl shadow-lg ring-1 ring-black/[0.04]";

const ROW_CLASS =
  "w-full px-3 py-2 text-left text-[11px] text-gray-800 transition-colors hover:bg-amber-50/90 border-b border-gray-50 last:border-b-0";

export interface ItemsPerPageDropdownProps {
  value: number;
  onChange: (value: number) => void;
  id?: string;
  sizes?: number[];
  disabled?: boolean;
}

export function ItemsPerPageDropdown({
  value,
  onChange,
  id,
  sizes = DEFAULT_PAGE_SIZES,
  disabled = false,
}: ItemsPerPageDropdownProps) {
  const [open, setOpen] = useState(false);
  const triggerId = id ?? "items-per-page-trigger";
  const listId = id ? `${id}-listbox` : "items-per-page-listbox";

  return (
    <div className="relative z-0 inline-flex">
      <button
        type="button"
        id={triggerId}
        disabled={disabled}
        className={`${TRIGGER_CLASS} ${disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer"}`}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-controls={listId}
        onClick={() => !disabled && setOpen((o) => !o)}
        onBlur={() => {
          window.setTimeout(() => setOpen(false), 180);
        }}
      >
        <span>{value}</span>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 text-gray-500 transition-transform ${open ? "rotate-180" : ""}`}
          aria-hidden
        />
      </button>
      {open && !disabled ? (
        <div id={listId} role="listbox" className={PANEL_CLASS}>
          {sizes.map((n) => (
            <button
              key={n}
              type="button"
              role="option"
              aria-selected={value === n}
              className={`${ROW_CLASS} ${
                value === n ? "bg-amber-50/90 font-semibold" : ""
              }`}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                onChange(n);
                setOpen(false);
              }}
            >
              {n}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
