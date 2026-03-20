"use client";

import type { CalendarFilter } from "./types";

const FILTER_LABELS: Record<CalendarFilter, string> = {
  all: "الكل",
  personal: "شخصية",
  shared: "مشتركة",
  meetings: "اجتماعات",
  appointments: "مواعيد",
  high_priority: "عالية الأولوية",
  overdue: "متأخرة",
  completed: "مكتملة",
  postponed: "مؤجلة",
};

interface CalendarFiltersBarProps {
  active: CalendarFilter;
  onFilter: (f: CalendarFilter) => void;
}

export function CalendarFiltersBar({ active, onFilter }: CalendarFiltersBarProps) {
  return (
    <div className="w-full rounded-2xl border border-[#EEF2F7] bg-white/95 p-2.5 shadow-[0_4px_14px_rgba(15,23,42,0.03)]" dir="rtl">
      <div className="flex items-center gap-3">
        <span className="shrink-0 text-[12px] font-semibold text-[#64748B]">نوع المهمة</span>
      <select
        value={active}
        onChange={(e) => onFilter(e.target.value as CalendarFilter)}
        className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-[13px] font-medium text-[#334155] outline-none transition-colors focus:border-[#0E4A8A]/50 focus:ring-2 focus:ring-[#0E4A8A]/10"
        aria-label="تصفية التقويم"
      >
        {(Object.keys(FILTER_LABELS) as CalendarFilter[]).map((f) => (
          <option key={f} value={f}>
            {FILTER_LABELS[f]}
          </option>
        ))}
      </select>
      </div>
    </div>
  );
}
