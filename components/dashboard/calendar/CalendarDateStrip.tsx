"use client";

import { useMemo } from "react";
import { dayToKey, eventsForDay, type CalendarEvent } from "@/lib/calendar-utils";

const WEEKDAY_SHORT = ["أحد", "إث", "ثلا", "أرب", "خم", "جم", "سب"];

interface CalendarDateStripProps {
  focusDate: Date;
  selectedDate: Date | null;
  events: CalendarEvent[];
  onSelectDate: (date: Date) => void;
}

export function CalendarDateStrip({
  focusDate,
  selectedDate,
  events,
  onSelectDate,
}: CalendarDateStripProps) {
  const today = useMemo(() => new Date(), []);
  const todayKey = dayToKey(today);

  const days = useMemo(() => {
    return [-3, -2, -1, 0, 1, 2, 3].map((offset) => {
      const d = new Date(focusDate);
      d.setDate(focusDate.getDate() + offset);
      return d;
    });
  }, [focusDate]);

  return (
    <section
      aria-label="شريط الأيام"
      className="w-full rounded-2xl border border-[#EEF2F7] bg-white/95 p-2.5 shadow-[0_6px_18px_rgba(15,23,42,0.04)]"
      dir="rtl"
    >
      <div className="flex gap-2 overflow-x-auto scrollbar-thin">
        {days.map((d) => {
          const key = dayToKey(d);
          const eventCount = eventsForDay(events, d).length;
          const isToday = key === todayKey;
          const isSelected = selectedDate ? dayToKey(selectedDate) === key : dayToKey(focusDate) === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => onSelectDate(d)}
              className={`shrink-0 min-w-[74px] rounded-xl border px-3 py-2.5 text-center transition-all ${
                isSelected
                  ? "border-[#0E4A8A]/40 bg-[#EFF6FF] shadow-[0_4px_12px_rgba(14,74,138,0.12)]"
                  : "border-[#EEF2F7] bg-white hover:bg-[#F8FAFC]"
              }`}
            >
              <p className={`text-[11px] font-medium ${isSelected ? "text-[#0E4A8A]" : "text-[#64748B]"}`}>
                {WEEKDAY_SHORT[d.getDay()]}
              </p>
              <p className={`mt-0.5 text-[15px] font-bold ${isSelected ? "text-[#0E4A8A]" : "text-[#0F172A]"}`}>
                {d.getDate()}
              </p>
              <div className="mt-1 flex items-center justify-center gap-1">
                {Array.from({ length: Math.min(eventCount, 3) }).map((_, i) => (
                  <span
                    key={i}
                    className={`inline-block h-1.5 w-1.5 rounded-full ${
                      isSelected ? "bg-[#0E4A8A]/70" : "bg-[#94A3B8]"
                    }`}
                  />
                ))}
                {eventCount > 3 && (
                  <span className={`text-[10px] ${isSelected ? "text-[#0E4A8A]/70" : "text-[#94A3B8]"}`}>
                    +{eventCount - 3}
                  </span>
                )}
                {eventCount === 0 && <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#E2E8F0]" />}
              </div>
              {isToday && (
                <span className="mt-1 inline-block rounded-full bg-[#0E4A8A]/10 px-1.5 py-0.5 text-[9px] font-semibold text-[#0E4A8A]">
                  اليوم
                </span>
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
}
