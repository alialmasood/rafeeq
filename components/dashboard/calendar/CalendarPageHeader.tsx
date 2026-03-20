"use client";

import { ChevronRight, ChevronLeft, Sparkles } from "lucide-react";
import type { CalendarViewMode } from "./types";

const VIEW_LABELS: Record<CalendarViewMode, string> = {
  day: "يوم",
  "3days": "3 أيام",
  week: "أسبوع",
  month: "شهر",
};

interface CalendarPageHeaderProps {
  title?: string;
  subtitle?: string;
  currentRangeLabel: string;
  onToday: () => void;
  onPrev: () => void;
  onNext: () => void;
  viewMode: CalendarViewMode;
  onViewModeChange: (mode: CalendarViewMode) => void;
  onSuggestTime?: () => void;
}

export function CalendarPageHeader({
  title = "التقويم",
  subtitle = "خطط يومك وأسبوعك بذكاء",
  currentRangeLabel,
  onToday,
  onPrev,
  onNext,
  viewMode,
  onViewModeChange,
  onSuggestTime,
}: CalendarPageHeaderProps) {
  return (
    <header className="space-y-5" dir="rtl">
      <div className="flex flex-col gap-2">
        <h1 className="text-[22px] sm:text-[24px] font-bold text-[#0F172A] tracking-tight leading-tight">
          {title}
        </h1>
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <p className="text-[13px] text-[#94A3B8] font-normal">{subtitle}</p>
          {onSuggestTime && (
            <button
              type="button"
              onClick={onSuggestTime}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-[13px] font-medium text-[#0E4A8A] bg-[#FEF3C7]/80 hover:bg-[#FDE68A]/90 transition-colors border border-[#FCD34D]/60"
              title="اقترح لي أفضل 3 أوقات حسب الفراغ والأولوية والطاقة"
            >
              <Sparkles className="h-4 w-4" strokeWidth={2} />
              اقترح لي وقت
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-3 w-full min-w-0">
          <button
            type="button"
            onClick={onToday}
            className="px-4 py-2 rounded-xl text-[13px] font-medium text-[#0E4A8A] bg-[#F0F9FF] hover:bg-[#E0F2FE] transition-colors border border-[#BAE6FD]/50 shrink-0"
          >
            اليوم
          </button>
          <div className="flex items-center flex-1 min-w-0 rounded-xl border border-[#F1F5F9] bg-white overflow-hidden shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
            <button
              type="button"
              onClick={onPrev}
              className="p-2.5 text-[#64748B] hover:bg-[#F8FAFC] hover:text-[#0F172A] transition-colors"
              aria-label="الفترة السابقة"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
            <span className="flex-1 min-w-0 px-4 py-2.5 text-[13px] font-medium text-[#0F172A] text-center truncate">
              {currentRangeLabel}
            </span>
            <button
              type="button"
              onClick={onNext}
              className="p-2.5 text-[#64748B] hover:bg-[#F8FAFC] hover:text-[#0F172A] transition-colors"
              aria-label="الفترة التالية"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-1.5 p-1.5 rounded-2xl bg-[#F8FAFC] w-full">
        {(Object.keys(VIEW_LABELS) as CalendarViewMode[]).map((mode) => (
          <button
            key={mode}
            type="button"
            onClick={() => onViewModeChange(mode)}
            className={`w-full px-4 py-2 rounded-xl text-[13px] font-medium transition-all ${
              viewMode === mode
                ? "bg-white text-[#0E4A8A] shadow-sm text-[#0E4A8A]"
                : "text-[#64748B] hover:text-[#334155] hover:bg-white/80"
            }`}
          >
            {VIEW_LABELS[mode]}
          </button>
        ))}
      </div>
    </header>
  );
}
