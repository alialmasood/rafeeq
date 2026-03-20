"use client";

import { useCallback } from "react";
import type { CalendarEvent } from "@/lib/calendar-utils";
import {
  eventsForDay,
  getFreeSlots,
  getConflicts,
  bestSlotForDuration,
  formatTimeShort,
  dayToKey,
} from "@/lib/calendar-utils";
import { X, ListTodo, Clock, Lightbulb } from "lucide-react";

const MONTH_NAMES = [
  "يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو",
  "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر",
];

function formatDuration(min: number): string {
  if (min < 60) return `${min} د`;
  const h = Math.floor(min / 60);
  const d = min % 60;
  return d ? `${h} س ${d} د` : `${h} س`;
}

interface MonthDayBottomSheetProps {
  date: Date;
  events: CalendarEvent[];
  onClose: () => void;
  onEventClick: (event: CalendarEvent) => void;
}

export function MonthDayBottomSheet({
  date,
  events,
  onClose,
  onEventClick,
}: MonthDayBottomSheetProps) {
  const handleBackdrop = useCallback(
    (e: React.MouseEvent) => {
      if (e.target === e.currentTarget) onClose();
    },
    [onClose]
  );

  const dayEvents = eventsForDay(events, date).sort(
    (a, b) => a.start.getTime() - b.start.getTime()
  );
  const freeSlots = getFreeSlots(events, date);
  const conflicts = getConflicts(dayEvents);
  const bestSlot = bestSlotForDuration(freeSlots, 30);
  const dateStr = date.toLocaleDateString("ar-SA", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  return (
    <div
      className="fixed inset-0 z-[9998] flex items-end justify-center bg-[#0F172A]/30 backdrop-blur-[2px]"
      onClick={handleBackdrop}
      role="dialog"
      aria-modal="true"
      aria-label="تفاصيل اليوم"
      dir="rtl"
    >
      <div
        className="w-full max-w-lg bg-white rounded-t-3xl shadow-[0_-8px_32px_rgba(0,0,0,0.12)] overflow-hidden animate-in slide-in-from-bottom duration-300"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 bg-white pt-3 pb-2 px-4 border-b border-[#F1F5F9]">
          <div className="w-10 h-1 rounded-full bg-[#CBD5E1] mx-auto mb-3" />
          <div className="flex items-center justify-between">
            <h2 className="text-[18px] font-semibold text-[#0F172A]">{dateStr}</h2>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-[#64748B] hover:bg-[#F1F5F9]"
              aria-label="إغلاق"
            >
              <X className="h-5 w-5" strokeWidth={1.75} />
            </button>
          </div>
        </div>

        <div className="max-h-[70vh] overflow-y-auto p-4 space-y-6">
          {/* مهام اليوم */}
          <section>
            <h3 className="flex items-center gap-2 text-[13px] font-semibold text-[#64748B] mb-3">
              <ListTodo className="h-4 w-4" strokeWidth={1.75} />
              مهام اليوم
            </h3>
            {dayEvents.length === 0 ? (
              <p className="text-[13px] text-[#94A3B8] py-2">لا مهام في هذا اليوم</p>
            ) : (
              <ul className="space-y-2">
                {dayEvents.map((e) => (
                  <li key={e.id}>
                    <button
                      type="button"
                      onClick={() => onEventClick(e)}
                      className="w-full text-right py-3 px-4 rounded-xl bg-[#F8FAFC] hover:bg-[#F0F9FF] border border-[#F1F5F9] text-[14px] font-medium text-[#0F172A] transition-colors"
                    >
                      <span className="text-[12px] text-[#64748B] font-normal ml-2">
                        {formatTimeShort(e.start)}
                      </span>
                      {e.title}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* الفترات المتاحة */}
          <section>
            <h3 className="flex items-center gap-2 text-[13px] font-semibold text-[#64748B] mb-3">
              <Clock className="h-4 w-4" strokeWidth={1.75} />
              الفترات المتاحة
            </h3>
            {freeSlots.length === 0 ? (
              <p className="text-[13px] text-[#94A3B8] py-2">لا توجد فترات فارغة طويلة</p>
            ) : (
              <ul className="space-y-2">
                {freeSlots.map((s, i) => (
                  <li
                    key={i}
                    className="py-3 px-4 rounded-xl bg-[#ECFDF5]/50 text-[#065F46] text-[13px] border border-[#D1FAE5]/50"
                  >
                    {formatTimeShort(s.start)} → {formatTimeShort(s.end)} · {formatDuration(s.minutes)}
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* اقتراحات */}
          <section>
            <h3 className="flex items-center gap-2 text-[13px] font-semibold text-[#64748B] mb-3">
              <Lightbulb className="h-4 w-4 text-[#D97706]/80" strokeWidth={1.75} />
              اقتراحات
            </h3>
            <div className="space-y-2 text-[13px] text-[#475569]">
              {bestSlot ? (
                <p>
                  أفضل وقت لإضافة مهمة قصيرة:{" "}
                  <strong className="text-[#0E4A8A]">{formatTimeShort(bestSlot.start)}</strong>
                </p>
              ) : (
                <p>اليوم مزدحم — لا فترات فارغة طويلة.</p>
              )}
              {conflicts.length > 0 && (
                <p className="text-[#D97706]">
                  يوجد {conflicts.length} تعارض — يُنصح بإعادة الجدولة.
                </p>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
