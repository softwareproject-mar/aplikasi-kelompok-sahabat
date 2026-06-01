import { useState } from "react";
import { createPortal } from "react-dom";
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight } from "lucide-react";
import {
  addDays,
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  format,
  isSameDay,
  isSameMonth,
  parse,
  startOfMonth,
  startOfWeek,
} from "date-fns";
import { id as localeId } from "date-fns/locale";

interface AppDatePickerProps {
  label: string;
  value: string | null;
  onChange: (value: string | null) => void;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
}

function parseIso(value: string | null): Date | null {
  if (!value) return null;
  const parsed = parse(value, "yyyy-MM-dd", new Date());
  return isNaN(parsed.getTime()) ? null : parsed;
}

function toIso(date: Date): string {
  return format(date, "yyyy-MM-dd");
}

function toDisplay(date: Date): string {
  return format(date, "dd/MM/yyyy");
}

export function AppDatePicker({
  label,
  value,
  onChange,
  placeholder = "dd/mm/yyyy",
  required,
  disabled,
}: AppDatePickerProps) {
  const selectedDate = parseIso(value);
  const [open, setOpen] = useState(false);
  const [currentMonth, setCurrentMonth] = useState<Date>(selectedDate ?? new Date());

  const handleSelectDate = (date: Date) => {
    onChange(toIso(date));
    setOpen(false);
  };

  const handleClear = () => {
    onChange(null);
    setOpen(false);
  };

  const handleToday = () => {
    const today = new Date();
    onChange(toIso(today));
    setCurrentMonth(today);
    setOpen(false);
  };

  const start = startOfWeek(startOfMonth(currentMonth), { locale: localeId });
  const days = eachDayOfInterval({ start, end: endOfMonth(currentMonth) });

  const weekdayHeaders = Array.from({ length: 7 }, (_, i) =>
    format(addDays(start, i), "EEEEE", { locale: localeId })
  );

  const displayValue = selectedDate ? toDisplay(selectedDate) : "";

  const popover =
    open && !disabled ? (
      <div
        className="fixed inset-0 z-[10000] flex items-center justify-center p-4 pointer-events-auto"
        role="dialog"
        aria-modal="true"
        aria-label={label}
      >
        <button
          type="button"
          tabIndex={-1}
          aria-hidden
          className="absolute inset-0 bg-black/40 border-0 cursor-default p-0"
          onMouseDown={(e) => {
            e.preventDefault();
            setOpen(false);
          }}
        />
        <div
          className="relative z-10 w-full max-w-xs max-h-[min(90vh,420px)] overflow-y-auto rounded-2xl bg-white shadow-xl border border-gray-200"
          onMouseDown={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between px-4 py-2 border-b border-gray-100 bg-white">
            <button
              type="button"
              onClick={() => setCurrentMonth((m) => addMonths(m, -1))}
              className="p-1 rounded-full hover:bg-gray-100"
            >
              <ChevronLeft size={18} className="text-[#1e4070]" />
            </button>
            <div className="text-sm font-semibold text-[#1e4070]">
              {format(currentMonth, "MMMM yyyy", { locale: localeId })}
            </div>
            <button
              type="button"
              onClick={() => setCurrentMonth((m) => addMonths(m, 1))}
              className="p-1 rounded-full hover:bg-gray-100"
            >
              <ChevronRight size={18} className="text-[#1e4070]" />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 px-3 pt-2 text-[11px] text-gray-400">
            {weekdayHeaders.map((d, i) => (
              <div key={`${i}-${d}`} className="text-center">
                {d}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1 px-3 pb-2 pt-1 text-sm">
            {days.map((day) => {
              const inMonth = isSameMonth(day, currentMonth);
              const isSelected = selectedDate ? isSameDay(day, selectedDate) : false;
              const isToday = isSameDay(day, new Date());

              const baseClasses =
                "w-9 h-9 mx-auto flex items-center justify-center rounded-full transition-colors";

              let classes = baseClasses;

              if (isSelected) {
                classes += " bg-[#1e4070] text-white";
              } else if (isToday) {
                classes += " border border-[#1e4070] text-[#1e4070]";
              } else if (!inMonth) {
                classes += " text-gray-300";
              } else {
                classes += " text-gray-700 hover:bg-amber-50";
              }

              return (
                <button
                  key={day.toISOString()}
                  type="button"
                  onClick={() => handleSelectDate(day)}
                  className={classes}
                >
                  {format(day, "d")}
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between px-4 py-2 bg-gray-50 border-t border-gray-100 text-xs font-medium text-[#1e4070]">
            <button type="button" onClick={handleClear} className="hover:underline">
              Clear
            </button>
            <button type="button" onClick={handleToday} className="hover:underline">
              Today
            </button>
          </div>
        </div>
      </div>
    ) : null;

  return (
    <div className="relative">
      <label className="block text-sm font-semibold text-[#1e4070] mb-2">
        {label}
        {required && <span className="text-red-500 ml-0.5">*</span>}
      </label>
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((prev) => !prev)}
        className={`w-full flex items-center justify-between px-4 py-2.5 bg-white rounded-xl border text-sm ${
          disabled
            ? "border-gray-200 text-gray-400 cursor-not-allowed"
            : "border-gray-200 text-gray-700 hover:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
        }`}
      >
        <span className={displayValue ? "" : "text-gray-400"}>
          {displayValue || placeholder}
        </span>
        <CalendarIcon size={18} className="text-gray-400 ml-2 flex-shrink-0" />
      </button>

      {popover && typeof document !== "undefined" && createPortal(popover, document.body)}
    </div>
  );
}
