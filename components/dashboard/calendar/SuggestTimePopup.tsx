"use client";

import { useCallback, useEffect } from "react";
import { createPortal } from "react-dom";
import { X, Zap, Clock } from "lucide-react";
import type { SuggestedSlot } from "@/lib/calendar-utils";
import { formatTimeShort } from "@/lib/calendar-utils";

interface SuggestTimePopupProps {
  open: boolean;
  onClose: () => void;
  slots: SuggestedSlot[];
  dateLabel: string;
  onSelectSlot?: (slot: SuggestedSlot) => void;
}

const REASON_ICONS: Record<SuggestedSlot["reason"], string> = {
  energy: "⚡",
  free: "🟢",
  priority: "🎯",
  focus: "📌",
};

const REASON_LABELS: Record<SuggestedSlot["reason"], string> = {
  energy: "ذروة طاقة",
  free: "فراغ",
  priority: "بعد مهمة مهمة",
  focus: "وقت تركيز",
};

export function SuggestTimePopup({
  open,
  onClose,
  slots,
  dateLabel,
  onSelectSlot,
}: SuggestTimePopupProps) {
  const handleBackdrop = useCallback(
    (e: React.MouseEvent) => {
      if (e.target === e.currentTarget) onClose();
    },
    [onClose]
  );

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const content = (
    <div
      className="fixed inset-0 z-[9999] flex flex-col justify-end bg-[#0F172A]/20 backdrop-blur-[2px] transition-opacity duration-200"
      onClick={handleBackdrop}
      role="dialog"
      aria-modal="true"
      aria-label="اقتراح أوقات"
      dir="rtl"
    >
      <div
        className="bg-white rounded-t-3xl shadow-[0_-8px_32px_rgba(0,0,0,0.12)] max-h-[85vh] overflow-hidden flex flex-col animate-in slide-in-from-bottom duration-300"
        onClick={(e) => e.stopPropagation()}
      >
        {/* مقبض السحب */}
        <div className="flex justify-center pt-3 pb-1 shrink-0">
          <div className="w-10 h-1 rounded-full bg-[#E2E8F0]" aria-hidden />
        </div>

        {/* الهيدر */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#F1F5F9] shrink-0">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#0E4A8A]/10 text-[#0E4A8A]">
              <Zap className="h-5 w-5" strokeWidth={1.75} />
            </span>
            <div>
              <h2 className="text-[18px] font-bold text-[#0F172A]">اقترح لي وقت</h2>
              <p className="text-[13px] text-[#64748B] mt-0.5">{dateLabel}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2.5 rounded-xl text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0F172A] transition-colors duration-200"
            aria-label="إغلاق"
          >
            <X className="h-5 w-5" strokeWidth={1.75} />
          </button>
        </div>

        {/* المحتوى */}
        <div className="p-5 overflow-y-auto flex-1 min-h-0">
          <p className="text-[13px] text-[#64748B] mb-5">
            أفضل 3 أوقات متاحة حسب الفراغ، الأولوية والطاقة:
          </p>
          {slots.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Clock className="h-14 w-14 text-[#E2E8F0] mb-4" strokeWidth={1.25} />
              <p className="text-[15px] font-semibold text-[#64748B]">لا توجد فترات فارغة كافية اليوم</p>
              <p className="text-[13px] text-[#94A3B8] mt-2">جرّب يومًا آخر أو قلّل مدة المهمة</p>
            </div>
          ) : (
            <ul className="space-y-3">
              {slots.map((s, i) => (
                <li key={i}>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectSlot?.(s);
                      onClose();
                    }}
                    className="w-full flex items-center gap-4 text-right p-4 rounded-2xl border border-[#F1F5F9] bg-[#FAFAFA]/80 hover:bg-[#F0F9FF]/90 hover:border-[#0E4A8A]/20 transition-all duration-200 group shadow-[0_1px_2px_rgba(0,0,0,0.03)]"
                  >
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white border border-[#E2E8F0] text-[20px] shadow-sm group-hover:border-[#0E4A8A]/30 group-hover:shadow-md transition-all duration-200">
                      {REASON_ICONS[s.reason]}
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="text-[16px] font-bold text-[#0F172A] tabular-nums">
                        {formatTimeShort(s.slot.start)} – {formatTimeShort(s.slot.end)}
                      </p>
                      <p className="text-[13px] text-[#64748B] mt-0.5">{s.label}</p>
                      <span className="inline-block mt-1.5 text-[11px] font-medium text-[#0E4A8A] bg-[#F0F9FF] px-2 py-0.5 rounded-lg">
                        {REASON_LABELS[s.reason]}
                      </span>
                    </div>
                    <span className="text-[12px] font-bold text-[#0E4A8A] bg-[#F0F9FF] px-3 py-1.5 rounded-xl shrink-0 tabular-nums">
                      {s.slot.minutes} د
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );

  return typeof document !== "undefined" ? createPortal(content, document.body) : null;
}
