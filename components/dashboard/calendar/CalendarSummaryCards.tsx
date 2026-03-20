"use client";

import { CheckSquare, Clock, Coffee, AlertCircle } from "lucide-react";

interface SummaryCardsProps {
  tasksToday: number;
  busyMinutes: number;
  freeMinutes: number;
  conflictsCount: number;
}

function formatMinutes(m: number): string {
  if (m < 60) return `${m} د`;
  const h = Math.floor(m / 60);
  const d = m % 60;
  return d ? `${h} س ${d} د` : `${h} س`;
}

const cardBase =
  "rounded-2xl border border-[#EEF2F7] bg-white min-w-0 px-3.5 py-3 shadow-[0_4px_14px_rgba(15,23,42,0.03)]";

export function CalendarSummaryCards({
  tasksToday,
  busyMinutes,
  freeMinutes,
  conflictsCount,
}: SummaryCardsProps) {
  return (
    <section aria-label="ملخص اليوم" className="grid grid-cols-2 lg:grid-cols-4 gap-2.5" dir="rtl">
      <div className={cardBase}>
        <div className="flex items-center gap-1.5 text-[#94A3B8] mb-1">
          <CheckSquare className="h-3.5 w-3.5 shrink-0 opacity-60" strokeWidth={1.75} />
          <span className="text-[11px] font-medium">مهام اليوم</span>
        </div>
        <p className="text-[19px] font-bold text-[#0F172A] tabular-nums leading-tight">{tasksToday}</p>
      </div>

      <div className={cardBase}>
        <div className="flex items-center gap-1.5 text-[#94A3B8] mb-1">
          <Clock className="h-3.5 w-3.5 shrink-0 opacity-60" strokeWidth={1.75} />
          <span className="text-[11px] font-medium">مشغول</span>
        </div>
        <p className="text-[17px] font-bold text-[#0E4A8A] tabular-nums leading-tight">{formatMinutes(busyMinutes)}</p>
      </div>

      <div className={cardBase}>
        <div className="flex items-center gap-1.5 text-[#94A3B8] mb-1">
          <Coffee className="h-3.5 w-3.5 shrink-0 opacity-60" strokeWidth={1.75} />
          <span className="text-[11px] font-medium">فارغ</span>
        </div>
        <p className="text-[17px] font-bold text-[#059669] tabular-nums leading-tight">{formatMinutes(freeMinutes)}</p>
      </div>

      <div className={cardBase}>
        <div className="flex items-center gap-1.5 text-[#94A3B8] mb-1">
          <AlertCircle className="h-3.5 w-3.5 shrink-0 opacity-60" strokeWidth={1.75} />
          <span className="text-[11px] font-medium">تعارضات</span>
        </div>
        <p className={`text-[19px] font-bold tabular-nums leading-tight ${conflictsCount > 0 ? "text-[#DC2626]" : "text-[#0F172A]"}`}>
          {conflictsCount}
        </p>
      </div>
    </section>
  );
}
