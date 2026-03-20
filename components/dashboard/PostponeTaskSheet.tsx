"use client";

import { useEffect, useState } from "react";
import { X, Calendar, CalendarCheck } from "lucide-react";

const OPTIONS: { id: string; label: string; getDate: () => string }[] = [
  { id: "today", label: "لاحقًا اليوم", getDate: () => new Date().toISOString().slice(0, 10) },
  { id: "tomorrow", label: "غدًا", getDate: () => { const d = new Date(); d.setDate(d.getDate() + 1); return d.toISOString().slice(0, 10); } },
  { id: "dayAfter", label: "بعد يومين", getDate: () => { const d = new Date(); d.setDate(d.getDate() + 2); return d.toISOString().slice(0, 10); } },
  { id: "thisWeek", label: "هذا الأسبوع", getDate: () => { const d = new Date(); const day = d.getDay(); const toSat = (6 - day + 7) % 7; d.setDate(d.getDate() + (toSat || 7)); return d.toISOString().slice(0, 10); } },
];

function formatDateAr(dateStr: string): string {
  const d = new Date(dateStr + "T12:00:00");
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString("ar-SA", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
}

export interface PostponeTaskSheetProps {
  open: boolean;
  onClose: () => void;
  onSelect: (dateISO: string) => void;
  taskTitle?: string;
}

export function PostponeTaskSheet({ open, onClose, onSelect, taskTitle }: PostponeTaskSheetProps) {
  const [showCustomDate, setShowCustomDate] = useState(false);
  const [customDate, setCustomDate] = useState("");

  useEffect(() => {
    if (open) {
      document.body.style.overflow = "hidden";
      setShowCustomDate(false);
      setCustomDate(new Date().toISOString().slice(0, 10));
    }
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  if (!open) return null;

  const handleSelect = (getDate: () => string) => {
    onSelect(getDate());
    onClose();
  };

  const handleCustomDateSubmit = () => {
    const trimmed = customDate?.trim();
    if (trimmed && /^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
      onSelect(trimmed);
      onClose();
    }
  };

  return (
    <>
      <div role="presentation" className="fixed inset-0 z-50 bg-black/40" aria-hidden onClick={onClose} />
      <div
        role="dialog"
        aria-modal
        aria-label="تأجيل المهمة"
        className="fixed inset-x-0 bottom-0 z-50 rounded-t-3xl bg-white shadow-[0_-8px_32px_rgba(0,0,0,0.12)] max-h-[70vh] flex flex-col"
        dir="rtl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="shrink-0 flex justify-center pt-2 pb-1">
          <div className="w-10 h-1 rounded-full bg-[#E2E8F0]" />
        </div>
        <div className="shrink-0 flex items-center justify-between gap-2 px-4 pb-3">
          <h2 className="text-lg font-bold text-[#15314B]">تأجيل المهمة</h2>
          <button type="button" onClick={onClose} aria-label="إغلاق" className="flex h-9 w-9 items-center justify-center rounded-full text-[#6C7A89] hover:bg-[#F1F5F9]">
            <X className="h-5 w-5" strokeWidth={2} />
          </button>
        </div>
        {taskTitle && (
          <p className="px-4 pb-2 text-[13px] text-[#64748B] line-clamp-1">المهمة: {taskTitle}</p>
        )}
        <div className="flex-1 overflow-y-auto px-4 pb-6 space-y-2">
          {OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => handleSelect(opt.getDate)}
              className="w-full flex items-center gap-3 rounded-xl bg-[#f8fafc] border border-[#e2e8f0]/50 px-4 py-3.5 text-right text-[14px] font-medium text-[#15314B] hover:bg-[#f1f5f9] transition-colors"
            >
              <Calendar className="h-4 w-4 text-[#0E4A8A]" strokeWidth={2} />
              {opt.label}
            </button>
          ))}

          <div className="pt-2">
            {showCustomDate ? (
              <div className="rounded-xl bg-[#f8fafc] border border-[#e2e8f0] p-4 space-y-3">
                <label className="block text-[13px] font-medium text-[#64748B]" htmlFor="postpone-custom-date">
                  اختر تاريخ التأجيل
                </label>
                <input
                  id="postpone-custom-date"
                  type="date"
                  value={customDate}
                  onChange={(e) => setCustomDate(e.target.value)}
                  min={new Date().toISOString().slice(0, 10)}
                  className="w-full rounded-lg border border-[#E2E8F0] px-4 py-3 text-[14px] text-[#15314B] focus:border-[#0E4A8A] focus:outline-none focus:ring-1 focus:ring-[#0E4A8A]"
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={handleCustomDateSubmit}
                    className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-[#0E4A8A] px-4 py-3 text-[14px] font-semibold text-white hover:bg-[#0c3d73] transition-colors"
                  >
                    <CalendarCheck className="h-4 w-4" strokeWidth={2} />
                    تأجيل إلى {customDate ? formatDateAr(customDate) : "التاريخ"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowCustomDate(false)}
                    className="rounded-xl border border-[#E2E8F0] px-4 py-3 text-[14px] font-medium text-[#64748B] hover:bg-[#F1F5F9] transition-colors"
                  >
                    إلغاء
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setShowCustomDate(true)}
                className="w-full flex items-center gap-3 rounded-xl bg-[#f8fafc] border border-[#e2e8f0]/50 px-4 py-3.5 text-right text-[14px] font-medium text-[#15314B] hover:bg-[#f1f5f9] transition-colors"
              >
                <CalendarCheck className="h-4 w-4 text-[#0E4A8A]" strokeWidth={2} />
                تاريخ مخصص
              </button>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
