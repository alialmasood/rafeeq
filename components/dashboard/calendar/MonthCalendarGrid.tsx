"use client";

import { useMemo } from "react";
import type { CalendarEvent } from "@/lib/calendar-utils";
import {
  eventsForDay,
  getDayLoadLevel,
  dayToKey,
  formatTimeShort,
  type DayLoadLevel,
} from "@/lib/calendar-utils";

const WEEKDAYS = ["أحد", "إثنين", "ثلاثاء", "أربعاء", "خميس", "جمعة", "سبت"];

/** لون نقطة حسب نوع المهمة */
const TYPE_DOT: Record<string, string> = {
  task: "bg-[#0E4A8A]",
  meeting: "bg-[#059669]",
  appointment: "bg-[#D97706]",
  followup: "bg-[#0284C7]",
  shared: "bg-[#059669]",
};

/** خلفية Heatmap حسب ضغط اليوم */
const HEATMAP_BG: Record<DayLoadLevel, string> = {
  light: "bg-[#F1F5F9]",
  medium: "bg-[#E0F2FE]/70",
  busy: "bg-[#0E4A8A]/15",
};

function getDaysInMonth(year: number, month: number): (number | null)[] {
  const first = new Date(year, month, 1);
  const last = new Date(year, month + 1, 0);
  const days: (number | null)[] = [];
  const startPad = first.getDay();
  for (let i = 0; i < startPad; i++) days.push(null);
  for (let d = 1; d <= last.getDate(); d++) days.push(d);
  while (days.length % 7 !== 0) days.push(null);
  while (days.length < 42) days.push(null);
  return days;
}

interface MonthCalendarGridProps {
  year: number;
  month: number;
  events: CalendarEvent[];
  selectedDate: Date | null;
  onSelectDay: (date: Date) => void;
  onEventClick: (event: CalendarEvent) => void;
}

export function MonthCalendarGrid({
  year,
  month,
  events,
  selectedDate,
  onSelectDay,
  onEventClick,
}: MonthCalendarGridProps) {
  const days = useMemo(() => getDaysInMonth(year, month), [year, month]);
  const today = useMemo(() => new Date(), []);
  const todayKey = dayToKey(today);

  return (
    <div className="rounded-2xl border border-[#E2E8F0] bg-white overflow-hidden shadow-[0_8px_24px_rgba(15,23,42,0.06)]" dir="rtl">
      <div className="grid grid-cols-7 gap-px bg-[#E2E8F0]">
        {WEEKDAYS.map((d) => (
          <div
            key={d}
            className="bg-[#F8FAFC] py-3 text-center text-[12px] font-semibold text-[#64748B]"
          >
            {d}
          </div>
        ))}
        {days.map((d, i) => {
          if (d === null) {
            return <div key={`e-${i}`} className="bg-[#F8FAFC] min-h-[82px] sm:min-h-[92px]" />;
          }
          const date = new Date(year, month, d);
          const key = dayToKey(date);
          const dayEvents = eventsForDay(events, date).sort(
            (a, b) => a.start.getTime() - b.start.getTime()
          );
          const load = getDayLoadLevel(events, date);
          const heatmapBg = HEATMAP_BG[load];
          const isToday = key === todayKey;
          const isSelected = selectedDate && dayToKey(selectedDate) === key;
          const isWeekend = date.getDay() === 5 || date.getDay() === 6;

          return (
            <div
              key={d}
              className={`min-h-[82px] sm:min-h-[92px] p-1 transition-all ${
                isSelected ? "ring-2 ring-[#0E4A8A]/45 ring-inset rounded-2xl" : ""
              } ${isToday ? "ring-2 ring-[#0E4A8A] ring-inset rounded-2xl shadow-[0_0_0_1px_rgba(14,74,138,0.2),0_8px_18px_rgba(14,74,138,0.16)]" : ""}`}
            >
              <button
                type="button"
                onClick={() => onSelectDay(date)}
                className={`w-full h-full text-right rounded-2xl p-2 transition-all flex flex-col ${
                  isToday
                    ? "bg-[#0E4A8A] text-white shadow-md"
                    : `${heatmapBg} hover:shadow-[0_4px_10px_rgba(15,23,42,0.08)] ${isWeekend ? "bg-[#F8FAFC]" : ""}`
                } ${isSelected && !isToday ? "ring-2 ring-[#0E4A8A]/40" : ""}`}
                aria-label={`اليوم ${d} وعدد المهام ${dayEvents.length}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center justify-center h-6 min-w-6 px-2 rounded-full text-[12px] font-bold ${
                      isToday ? "bg-white text-[#0E4A8A]" : "bg-white/90 text-[#0F172A]"
                    }`}
                  >
                    {d}
                  </span>
                  {dayEvents.length > 0 && (
                    <span
                      className={`text-[10px] font-semibold ${
                        isToday ? "text-white/90" : "text-[#64748B]"
                      }`}
                    >
                      {dayEvents.length} مهام
                    </span>
                  )}
                </div>
                {dayEvents.length > 0 && (
                  <div className="mt-2 space-y-1">
                    {dayEvents.slice(0, 1).map((e) => (
                      <div
                        key={e.id}
                        className={`flex items-center gap-1.5 rounded-lg px-2 py-1 text-[10px] font-medium truncate ${
                          isToday ? "bg-white/15 text-white" : "bg-white/80 text-[#334155]"
                        }`}
                        title={e.title}
                      >
                        <span
                          className={`inline-block w-1.5 h-1.5 rounded-full shrink-0 ${TYPE_DOT[e.type] ?? TYPE_DOT.task} ${
                            isToday ? "!bg-white/90" : ""
                          }`}
                        />
                        <span className="shrink-0">{formatTimeShort(e.start)}</span>
                        <span className="truncate">{e.title}</span>
                      </div>
                    ))}
                    {dayEvents.length > 1 && (
                      <span className={`block text-[10px] text-right ${isToday ? "text-white/80" : "text-[#64748B]"}`}>
                        +{dayEvents.length - 1} المزيد
                      </span>
                    )}
                  </div>
                )}
                <p className={`text-[10px] mt-auto pt-1 font-semibold ${isToday ? "text-white/80" : "text-[#64748B]"}`}>
                  {load === "busy" ? "مزدحم" : load === "medium" ? "متوسط" : "خفيف"}
                </p>
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
