"use client";

import { useMemo, useState, useEffect, useRef } from "react";
import type { CalendarEvent } from "@/lib/calendar-utils";
import {
  getGridHoursBetween,
  formatTimeShort,
  eventsForDay,
  dayToKey,
  getFreeSlots,
  getDayLoadLevel,
  type DayLoadLevel,
} from "@/lib/calendar-utils";
import { Users } from "lucide-react";

const ROW_HEIGHT = 52;
const DEFAULT_START_HOUR = 8;
const DEFAULT_END_HOUR = 18;
const MIN_START_HOUR = 6;
const MAX_END_HOUR = 22;

function toHourFraction(d: Date): number {
  return d.getHours() + d.getMinutes() / 60;
}

function pctFromHour(hour: number, gridStartHour: number, gridEndHour: number): number {
  return ((hour - gridStartHour) / (gridEndHour - gridStartHour)) * 100;
}

const TYPE_STYLES: Record<string, { bg: string; border: string; text: string; badge: string }> = {
  task: { bg: "bg-[#F8FAFC]", border: "border-r-4 border-r-[#0E4A8A]/60 border-[#E2E8F0]/80", text: "text-[#0F172A]", badge: "مهمة" },
  meeting: { bg: "bg-[#F0FDF4]", border: "border-r-4 border-r-[#059669]/60 border-[#E2E8F0]/80", text: "text-[#14532D]", badge: "اجتماع" },
  appointment: { bg: "bg-[#FFFBEB]", border: "border-r-4 border-r-[#D97706]/60 border-[#E2E8F0]/80", text: "text-[#92400E]", badge: "موعد" },
  followup: { bg: "bg-[#F0F9FF]", border: "border-r-4 border-r-[#0284C7]/55 border-[#E2E8F0]/80", text: "text-[#0C4A6E]", badge: "متابعة" },
  shared: { bg: "bg-[#ECFDF5]", border: "border-r-4 border-r-[#059669]/55 border-[#E2E8F0]/80", text: "text-[#065F46]", badge: "مشتركة" },
};

const PRIORITY_ACCENT: Record<string, string> = {
  high: "bg-[#D97706]",
  medium: "bg-[#0E4A8A]/50",
  low: "bg-[#94A3B8]/50",
};

const LOAD_STYLES: Record<DayLoadLevel, { label: string; bar: string; text: string }> = {
  light: { label: "خفيف", bar: "bg-[#22C55E]/60", text: "text-[#059669]" },
  medium: { label: "متوسط", bar: "bg-[#0E4A8A]/50", text: "text-[#0E4A8A]" },
  busy: { label: "مزدحم", bar: "bg-[#D97706]/60", text: "text-[#D97706]" },
};

function formatDuration(min: number): string {
  if (min < 60) return `${min} د`;
  const h = Math.floor(min / 60);
  const d = min % 60;
  return d ? `${h} س ${d} د` : `${h} س`;
}

export interface TimeSlotClickPayload {
  start: Date;
  end: Date;
  day: Date;
  minutes: number;
}

interface TimeGridCalendarProps {
  days: Date[];
  events: CalendarEvent[];
  currentDate: Date;
  onEventClick: (event: CalendarEvent) => void;
  onAddTaskInSlot?: (payload: TimeSlotClickPayload) => void;
}

export function TimeGridCalendar({
  days,
  events,
  currentDate: _currentDate,
  onEventClick,
  onAddTaskInSlot,
}: TimeGridCalendarProps) {
  const [now, setNow] = useState(() => new Date());
  const nowLineRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 60 * 1000);
    return () => clearInterval(t);
  }, []);

  const todayKey = dayToKey(now);
  const isViewingToday = days.some((d) => dayToKey(d) === todayKey);

  const { gridStartHour, gridEndHour } = useMemo(() => {
    let minStart = Number.POSITIVE_INFINITY;
    let maxEnd = Number.NEGATIVE_INFINITY;

    for (const day of days) {
      const dayEvents = eventsForDay(events, day);
      for (const e of dayEvents) {
        minStart = Math.min(minStart, toHourFraction(e.start));
        maxEnd = Math.max(maxEnd, toHourFraction(e.end));
      }
    }

    if (!Number.isFinite(minStart) || !Number.isFinite(maxEnd)) {
      return { gridStartHour: DEFAULT_START_HOUR, gridEndHour: DEFAULT_END_HOUR };
    }

    let start = Math.floor((minStart - 0.5) * 2) / 2;
    let end = Math.ceil((maxEnd + 0.5) * 2) / 2;
    start = Math.max(MIN_START_HOUR, start);
    end = Math.min(MAX_END_HOUR, end);

    if (end - start < 6) {
      const mid = (minStart + maxEnd) / 2;
      start = Math.max(MIN_START_HOUR, Math.floor((mid - 3) * 2) / 2);
      end = Math.min(MAX_END_HOUR, start + 6);
      if (end - start < 6) start = Math.max(MIN_START_HOUR, end - 6);
    }

    if (end <= start) {
      return { gridStartHour: DEFAULT_START_HOUR, gridEndHour: DEFAULT_END_HOUR };
    }

    return { gridStartHour: start, gridEndHour: end };
  }, [days, events]);

  const gridHours = useMemo(
    () => getGridHoursBetween(gridStartHour, gridEndHour),
    [gridStartHour, gridEndHour]
  );

  useEffect(() => {
    if (isViewingToday) {
      setTimeout(() => {
        nowLineRef.current?.scrollIntoView({ block: "center", behavior: "smooth" });
      }, 180);
    }
  }, [isViewingToday, gridStartHour, gridEndHour]);

  const showNow =
    days.some((d) => dayToKey(d) === dayToKey(now)) &&
    toHourFraction(now) >= gridStartHour &&
    toHourFraction(now) <= gridEndHour;
  const nowPct = showNow ? pctFromHour(toHourFraction(now), gridStartHour, gridEndHour) : -1;
  const nowTimeLabel = now.toLocaleTimeString("ar-SA", { hour: "2-digit", minute: "2-digit", hour12: true });

  return (
    <div className="rounded-2xl border border-[#F1F5F9] bg-white overflow-hidden shadow-[0_1px_3px_rgba(0,0,0,0.04)] transition-all duration-200" dir="rtl">
      <div className="px-4 py-2 border-b border-[#F1F5F9] bg-[#F8FAFC]/80 text-[11px] text-[#64748B]">
        النطاق الذكي: {formatTimeShort(gridHours[0] ?? new Date())} - {formatTimeShort(gridHours[gridHours.length - 1] ?? new Date())}
      </div>

      <div className="flex">
        <div className="w-14 sm:w-16 shrink-0 border-l border-[#F1F5F9] bg-[#FAFAFA] flex flex-col">
          {gridHours.map((h, i) => (
            <div
              key={i}
              className="flex items-start justify-end pr-2 pt-1 border-b border-[#F1F5F9] shrink-0"
              style={{ height: ROW_HEIGHT }}
            >
              <span className="text-[11px] font-medium text-[#64748B]">{formatTimeShort(h)}</span>
            </div>
          ))}
        </div>

        <div className="flex-1 flex min-w-0 overflow-x-auto">
          {days.map((day) => {
            const key = dayToKey(day);
            const dayEvents = eventsForDay(events, day).sort((a, b) => a.start.getTime() - b.start.getTime());
            const freeSlots = getFreeSlots(events, day);
            const loadLevel = getDayLoadLevel(events, day);
            const loadStyle = LOAD_STYLES[loadLevel];
            const isToday = key === todayKey;
            const showNowLine = dayToKey(day) === dayToKey(now) && nowPct >= 0;

            const eventsInWindow = dayEvents.filter((e) => {
              const evStart = toHourFraction(e.start);
              const evEnd = toHourFraction(e.end);
              return evEnd > gridStartHour && evStart < gridEndHour;
            });

            return (
              <div
                key={key}
                className={`flex-1 min-w-0 border-l border-[#F1F5F9] relative overflow-hidden flex flex-col transition-shadow duration-200 ${
                  isToday ? "ring-2 ring-[#0E4A8A]/20 ring-inset rounded-t-xl bg-[#F0F9FF]/30" : ""
                }`}
              >
                <div className={`h-0.5 shrink-0 ${loadStyle.bar} opacity-70`} title={loadStyle.label} aria-hidden />
                <div className="flex flex-col items-center py-2 border-b border-[#F1F5F9] bg-white/95 shrink-0">
                  <span className="block text-[11px] font-medium text-[#64748B]">
                    {day.toLocaleDateString("ar-SA", { weekday: "short" })}
                  </span>
                  <p className={`text-[15px] font-bold mt-0.5 tabular-nums ${isToday ? "text-[#0E4A8A]" : "text-[#0F172A]"}`}>
                    {day.getDate()}
                  </p>
                  <div className="mt-1.5 flex items-center gap-1.5 flex-wrap justify-center">
                    <span className="text-[10px] font-medium text-[#64748B]">{dayEvents.length} مهام</span>
                    <span className={`text-[10px] font-medium ${loadStyle.text}`}>{loadStyle.label}</span>
                  </div>
                </div>

                {eventsInWindow.length === 0 ? (
                  <div className="flex items-center justify-center px-2 py-4 border-b border-[#F1F5F9] bg-[#FAFAFA] shrink-0" style={{ height: gridHours.length * ROW_HEIGHT }}>
                    <p className="text-[12px] text-[#94A3B8] text-center">لا مهام في هذا النطاق</p>
                  </div>
                ) : (
                  <div className="relative shrink-0 transition-[height] duration-300" style={{ height: gridHours.length * ROW_HEIGHT }}>
                    <div className="absolute inset-0 pointer-events-none">
                      <div className="absolute left-0 right-0 h-[35%] bg-white" style={{ top: "0%" }} />
                      <div className="absolute left-0 right-0 h-[30%] bg-[#F8FAFC]" style={{ top: "35%" }} />
                      <div className="absolute left-0 right-0 h-[35%] bg-[#F0F9FF]/40" style={{ top: "65%" }} />
                    </div>

                    {showNowLine && (
                      <div
                        ref={dayToKey(day) === dayToKey(now) ? nowLineRef : undefined}
                        className="absolute left-0 right-0 z-30 flex items-center"
                        style={{ top: `${nowPct}%` }}
                      >
                        <span className="absolute right-2 -translate-y-1/2 flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-[#DC2626] text-white text-[11px] font-medium shadow-sm whitespace-nowrap z-10">
                          <span className="w-1.5 h-1.5 rounded-full bg-white" />
                          الآن {nowTimeLabel}
                        </span>
                        <div className="absolute left-0 right-0 h-0.5 bg-[#DC2626] mt-0.5" />
                      </div>
                    )}

                    {freeSlots.map((slot, idx) => {
                      const slotStart = Math.max(toHourFraction(slot.start), gridStartHour);
                      const slotEnd = Math.min(toHourFraction(slot.end), gridEndHour);
                      if (slotEnd <= slotStart) return null;
                      const top = pctFromHour(slotStart, gridStartHour, gridEndHour);
                      const h = pctFromHour(slotEnd, gridStartHour, gridEndHour) - top;
                      if (h < 2) return null;
                      return (
                        <button
                          key={`free-${key}-${idx}`}
                          type="button"
                          onClick={() =>
                            onAddTaskInSlot?.({
                              start: slot.start,
                              end: slot.end,
                              day,
                              minutes: slot.minutes,
                            })
                          }
                          className="absolute left-1 right-1 rounded-lg border border-dashed border-[#E2E8F0]/80 bg-transparent hover:bg-[#F8FAFC]/80 hover:border-[#0E4A8A]/25 z-0 group transition-all duration-200 cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#0E4A8A]/20 focus:ring-inset"
                          style={{ top: `${top}%`, height: `${h}%`, minHeight: 24 }}
                          title={`فراغ ${slot.minutes >= 60 ? `${Math.floor(slot.minutes / 60)} ساعة` : `${slot.minutes} دقيقة`} — انقر لإضافة مهمة`}
                        >
                          <span className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200 text-[11px] font-medium text-[#64748B]">
                            + إضافة مهمة
                          </span>
                        </button>
                      );
                    })}

                    {dayEvents.map((ev, idx) => {
                      const nextEv = dayEvents[idx + 1];
                      if (!nextEv) return null;
                      const gapStart = Math.max(toHourFraction(ev.end), gridStartHour);
                      const gapEnd = Math.min(toHourFraction(nextEv.start), gridEndHour);
                      if (gapEnd <= gapStart) return null;
                      const gapMin = Math.round((nextEv.start.getTime() - ev.end.getTime()) / (60 * 1000));
                      if (gapMin <= 0) return null;
                      const top = pctFromHour(gapStart, gridStartHour, gridEndHour);
                      const h = pctFromHour(gapEnd, gridStartHour, gridEndHour) - top;
                      if (h < 1) return null;
                      return (
                        <div
                          key={`gap-${ev.id}-${nextEv.id}`}
                          className="absolute left-2 right-2 flex items-center justify-center text-[10px] text-[#94A3B8] font-medium z-10"
                          style={{ top: `${top}%`, height: `${h}%`, minHeight: 20 }}
                          title={`${gapMin} دقيقة فراغ`}
                        >
                          ⏳ {gapMin} د فراغ
                        </div>
                      );
                    })}

                    {dayEvents.map((ev) => {
                      const evStart = Math.max(toHourFraction(ev.start), gridStartHour);
                      const evEnd = Math.min(toHourFraction(ev.end), gridEndHour);
                      if (evEnd <= evStart) return null;
                      const top = pctFromHour(evStart, gridStartHour, gridEndHour);
                      const height = pctFromHour(evEnd, gridStartHour, gridEndHour) - top;
                      const durationMin = Math.round((ev.end.getTime() - ev.start.getTime()) / (60 * 1000));
                      const style = TYPE_STYLES[ev.type] ?? TYPE_STYLES.task;

                      return (
                        <button
                          key={ev.id}
                          type="button"
                          onClick={() => onEventClick(ev)}
                          className={`absolute left-2 right-2 rounded-2xl text-right overflow-hidden border shadow-sm z-20 ${style.bg} ${style.border} ${style.text} hover:shadow-md hover:border-opacity-80 transition-all py-2.5 px-3.5`}
                          style={{ top: `${top}%`, height: `${Math.max(height, 12)}%`, minHeight: 44 }}
                        >
                          <span
                            className={`absolute left-0 top-0 h-full w-1 ${PRIORITY_ACCENT[ev.priority] ?? PRIORITY_ACCENT.medium}`}
                            aria-hidden
                          />
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0 flex-1">
                              <div className="mb-1.5 flex items-center gap-1.5">
                                <span className="rounded-full bg-white/90 px-1.5 py-0.5 text-[10px] font-medium text-[#64748B]">
                                  {style.badge}
                                </span>
                                {ev.isShared && (
                                  <span className="rounded-full bg-[#DCFCE7] px-1.5 py-0.5 text-[10px] font-medium text-[#15803D]">
                                    مشتركة
                                  </span>
                                )}
                              </div>
                              <p className="text-[13px] font-semibold truncate leading-snug">{ev.title}</p>
                              <div className="flex items-center gap-2 mt-1 flex-wrap">
                                <span className="text-[11px] text-[#475569]">{formatTimeShort(ev.start)}</span>
                                <span className="text-[11px] text-[#64748B]">· {formatDuration(durationMin)}</span>
                              </div>
                            </div>
                            {ev.isShared && (
                              <span className="shrink-0 p-1 rounded-lg bg-white/80 border border-[#DCFCE7]">
                                <Users className="h-4 w-4 text-[#059669]" strokeWidth={1.75} />
                              </span>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
