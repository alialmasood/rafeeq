"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import { ChevronLeft, Layers } from "lucide-react";
import { getCurrentUserId } from "@/lib/auth-client";
import {
  toCalendarEvent,
  eventTypeFromTask,
  eventsForDay,
  formatTimeShort,
  dayToKey,
} from "@/lib/calendar-utils";
import type { CalendarEvent } from "@/lib/calendar-utils";
import { buildPositionedEvents } from "@/lib/day-view-overlap";
import type { TaskForCalendar } from "@/components/dashboard/calendar/types";
import { BottomNavigation } from "@/components/dashboard/BottomNavigation";
import { TasksRefreshPolling } from "@/components/dashboard/TasksRefreshPolling";

const WEEKDAY_LONG = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
const MONTHS = [
  "يناير",
  "فبراير",
  "مارس",
  "أبريل",
  "مايو",
  "يونيو",
  "يوليو",
  "أغسطس",
  "سبتمبر",
  "أكتوبر",
  "نوفمبر",
  "ديسمبر",
];

/** محرك زمني دقيق لـ Day View — جاهز لـ overlap و drag & drop */
const DAY_START_MIN = 6 * 60; // 06:00 صباحًا
const DAY_END_MIN = 22 * 60; // 22:00 = 10 مساءً
const TOTAL_WINDOW_MIN = DAY_END_MIN - DAY_START_MIN; // 960 دقيقة
const ROW_HEIGHT = 72; // ارتفاع سطر الساعة (ساعة = 72px)
const PIXELS_PER_MINUTE = ROW_HEIGHT / 60; // 1.2 px/dakika
const MIN_CARD_HEIGHT = 72; // حد أدنى لارتفاع البطاقة لعرض العنوان والوقت كاملًا

/** تحويل وقت إلى دقائق منذ بداية اليوم (منتصف الليل) */
function minutesOfDay(d: Date): number {
  return d.getHours() * 60 + d.getMinutes();
}

/** تحويل وقت إلى دقائق منذ بداية النافذة (6:00) */
function minutesFromWindowStart(d: Date): number {
  return minutesOfDay(d) - DAY_START_MIN;
}

/**
 * حساب موقع وارتفاع المهمة بناءً على الوقت بدقة
 * top = (minutes_from_start / total_minutes) * container_height
 * height = (duration / total_minutes) * container_height
 */
function computeTimePosition(
  startMin: number,
  endMin: number,
  containerHeight: number
): { topPx: number; heightPx: number } {
  const clampedStart = Math.max(0, Math.min(startMin, TOTAL_WINDOW_MIN));
  const clampedEnd = Math.max(clampedStart, Math.min(endMin, TOTAL_WINDOW_MIN));
  const durationMin = clampedEnd - clampedStart;
  if (durationMin <= 0) return { topPx: 0, heightPx: 0 };

  const topPx = (clampedStart / TOTAL_WINDOW_MIN) * containerHeight;
  const heightPx = (durationMin / TOTAL_WINDOW_MIN) * containerHeight;
  return { topPx, heightPx };
}

function dateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function parseDateFromParam(value: string | null): Date {
  if (!value) return new Date();
  const parts = value.split("-").map(Number);
  if (parts.length !== 3) return new Date();
  const [y, m, d] = parts;
  if (!Number.isFinite(y) || !Number.isFinite(m) || !Number.isFinite(d)) return new Date();
  return new Date(y, m - 1, d);
}

function tasksToEvents(tasks: TaskForCalendar[]): CalendarEvent[] {
  const out: CalendarEvent[] = [];
  for (const t of tasks) {
    if (!t.dueDate || t.status === "archived") continue;
    const type = eventTypeFromTask(t.category, t.sharedWithMe);
    out.push(
      toCalendarEvent(t.id, t.title, t.dueDate, t.dueTime ?? undefined, {
        type,
        priority: t.priority ?? "medium",
        isShared: t.sharedWithMe,
        status: t.status,
        category: t.category ?? undefined,
        description: t.description,
      })
    );
  }
  return out;
}

function DayCalendarPageContent() {
  const searchParams = useSearchParams();
  const dateParam = searchParams.get("date");
  const selectedDate = useMemo(() => parseDateFromParam(dateParam), [dateParam]);
  const selectedKey = dateKey(selectedDate);

  const [tasks, setTasks] = useState<TaskForCalendar[]>([]);
  const [loading, setLoading] = useState(true);
  const [now, setNow] = useState(() => new Date());
  const userId = getCurrentUserId();

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 60 * 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      if (!userId) {
        setTasks([]);
        setLoading(false);
        return;
      }
      try {
        const res = await fetch("/api/tasks", { headers: { "X-User-Id": userId } });
        const data = await res.json();
        if (!cancelled && data?.ok && Array.isArray(data.tasks)) {
          setTasks(data.tasks);
        } else if (!cancelled) {
          setTasks([]);
        }
      } catch {
        if (!cancelled) setTasks([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [userId]);

  const events = useMemo(() => tasksToEvents(tasks), [tasks]);
  const dayEvents = useMemo(() => eventsForDay(events, selectedDate).sort((a, b) => a.start.getTime() - b.start.getTime()), [events, selectedKey]);

  const hours = useMemo(() => {
    const totalHours = TOTAL_WINDOW_MIN / 60;
    return Array.from({ length: totalHours }, (_, i) => DAY_START_MIN / 60 + i);
  }, []);

  const timelineHeight = hours.length * ROW_HEIGHT;

  const blocks = useMemo(() => {
    type Block = {
      event: CalendarEvent;
      topPx: number;
      heightPx: number;
      leftPct: number;
      widthPct: number;
      laneCount: number;
    };

    const positioned = buildPositionedEvents(dayEvents, true);
    if (positioned.length === 0) return [] as Block[];

    const result: Block[] = [];

    for (const { event, leftPct, widthPct, laneCount } of positioned) {
      const startFromWindow = minutesFromWindowStart(event.start);
      const endFromWindow = minutesFromWindowStart(event.end);
      const { topPx, heightPx } = computeTimePosition(
        startFromWindow,
        endFromWindow,
        timelineHeight
      );
      if (heightPx <= 0) continue;

      result.push({
        event,
        topPx,
        heightPx,
        leftPct,
        widthPct,
        laneCount,
      });
    }

    return result;
  }, [dayEvents, timelineHeight]);

  const isToday = dateKey(selectedDate) === dateKey(new Date());

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#F0F4F8] to-[#E8EEF5] w-full overflow-x-hidden" dir="rtl">
      <TasksRefreshPolling />
      <div className="mx-auto flex min-h-screen w-full flex-col px-4 pt-4 pb-28 sm:pb-32 lg:max-w-4xl lg:px-6 lg:pt-4">
        <div className="flex-1 min-w-0 flex flex-col gap-5">
          {/* هيدر محسّن */}
          <header className="flex items-center justify-between gap-3">
            <Link
              href="/dashboard/calendar"
              className="inline-flex items-center gap-2 rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-[13px] font-medium text-[#0E4A8A] shadow-[0_1px_3px_rgba(0,0,0,0.04)] hover:bg-[#F8FAFC] hover:border-[#CBD5E1] transition-all active:scale-[0.98]"
            >
              <ChevronLeft className="h-4 w-4" strokeWidth={2.5} />
              رجوع
            </Link>

            <div className="flex-1 min-w-0 flex flex-col items-center sm:items-end text-center sm:text-right">
              <div className="flex items-center gap-2 flex-wrap justify-center sm:justify-end">
                <span className="text-[22px] sm:text-[24px] font-bold text-[#0F172A] tracking-tight">
                  {WEEKDAY_LONG[selectedDate.getDay()]}
                </span>
                {isToday && (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-lg bg-[#0E4A8A]/10 text-[#0E4A8A] text-[11px] font-semibold">
                    اليوم
                  </span>
                )}
              </div>
              <div className="text-[13px] text-[#64748B] mt-1 font-medium">
                {selectedDate.getDate()} {MONTHS[selectedDate.getMonth()]} {selectedDate.getFullYear()}
              </div>
            </div>

            <div className="w-[72px] sm:w-[90px]" />
          </header>

          {/* جدول اليوم */}
          <section className="rounded-3xl border border-[#E2E8F0] bg-white shadow-[0_4px_24px_rgba(15,23,42,0.06)] overflow-hidden">
            <div className="grid grid-cols-[70px_1fr] sm:grid-cols-[80px_1fr]">
              {/* عمود الساعات */}
              <div
                className="bg-[#F8FAFC] border-l border-[#E2E8F0] relative"
                style={{ height: timelineHeight }}
              >
                {hours.map((h, idx) => {
                  const d = new Date(selectedDate);
                  d.setHours(h, 0, 0, 0);
                  const label = formatTimeShort(d);
                  const isNoon = h === 12;
                  return (
                    <div
                      key={h}
                      className={`flex items-center justify-end pr-2.5 sm:pr-3 border-b border-[#E2E8F0]/80 ${
                        isNoon ? "bg-[#F1F5F9]/50" : ""
                      }`}
                      style={{ height: ROW_HEIGHT }}
                    >
                      <span className={`text-[11px] font-semibold leading-none tabular-nums ${
                        isNoon ? "text-[#64748B]" : "text-[#94A3B8]"
                      }`}>
                        {label}
                      </span>
                    </div>
                  );
                })}

                <div className="absolute bottom-1 left-0 right-0 flex justify-end pr-2.5 sm:pr-3 pointer-events-none">
                  <span className="text-[11px] font-semibold text-[#94A3B8] leading-none">
                    {formatTimeShort(
                      new Date(
                        selectedDate.getFullYear(),
                        selectedDate.getMonth(),
                        selectedDate.getDate(),
                        22,
                        0,
                        0,
                        0
                      )
                    )}
                  </span>
                </div>
              </div>

              {/* منطقة المهام */}
              <div className="relative overflow-hidden px-2 sm:px-3 bg-[#FAFBFC]" style={{ height: timelineHeight }}>
                {/* خط الوقت الحالي (عند عرض اليوم) */}
                {isToday && (() => {
                  const minFromStart = minutesFromWindowStart(now);
                  if (minFromStart < 0 || minFromStart > TOTAL_WINDOW_MIN) return null;
                  const topPx = (minFromStart / TOTAL_WINDOW_MIN) * timelineHeight;
                  return (
                    <div
                      className="absolute left-0 right-0 z-10 pointer-events-none flex items-center"
                      style={{ top: `${topPx}px` }}
                    >
                      <div className="h-0.5 flex-1 bg-[#0E4A8A]/90" />
                      <span className="mx-1 px-1.5 py-0.5 rounded bg-[#0E4A8A] text-[9px] font-bold text-white shrink-0">
                        الآن
                      </span>
                      <div className="h-0.5 flex-1 bg-[#0E4A8A]/90" />
                    </div>
                  );
                })()}
                {/* خطوط الساعات */}
                {hours.map((h, idx) => (
                  <div
                    key={h}
                    className={`absolute left-0 right-0 border-b ${
                      idx % 2 === 0 ? "border-[#E2E8F0]/60" : "border-[#E2E8F0]/40"
                    }`}
                    style={{ top: idx * ROW_HEIGHT }}
                  />
                ))}
                <div
                  className="absolute left-0 right-0 border-b border-[#E2E8F0]/60"
                  style={{ top: timelineHeight }}
                />

                {loading ? (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
                    <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#E2E8F0] border-t-[#0E4A8A]" />
                    <span className="text-[13px] font-medium text-[#64748B]">جاري تحميل المهام...</span>
                  </div>
                ) : blocks.length === 0 ? (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 px-6">
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F1F5F9]">
                      <svg className="h-7 w-7 text-[#94A3B8]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                    <span className="text-[15px] font-semibold text-[#475569]">لا توجد مهام في هذا اليوم</span>
                    <span className="text-[13px] text-[#94A3B8] text-center">أضف مهمة من لوحة التحكم أو التقويم</span>
                  </div>
                ) : (
                  blocks.map(({ event, topPx, heightPx, leftPct, widthPct, laneCount }) => {
                    const displayHeight = Math.max(heightPx, MIN_CARD_HEIGHT);
                    const isOverlapping = laneCount > 1;
                    return (
                      <div
                        key={event.id}
                        className={`absolute rounded-xl pl-3 pr-4 py-2.5 overflow-hidden cursor-pointer transition-all duration-200 active:scale-[0.98] touch-manipulation ${
                          isOverlapping
                            ? "border border-amber-300/50 bg-gradient-to-br from-amber-50/80 to-[#FFFBEB]/60 shadow-[0_2px_8px_rgba(245,158,11,0.12)]"
                            : "border border-[#BFDBFE]/60 bg-white shadow-[0_2px_8px_rgba(14,74,138,0.06)] hover:shadow-[0_4px_12px_rgba(14,74,138,0.1)]"
                        }`}
                        style={{
                          top: `${topPx}px`,
                          height: `${displayHeight}px`,
                          left: `${leftPct}%`,
                          width: `${widthPct}%`,
                        }}
                        title={isOverlapping ? `${event.title} — مهام متداخلة في الوقت` : event.title}
                      >
                        <span
                          className={`pointer-events-none absolute right-0 top-0 bottom-0 w-[3px] rounded-r-xl ${
                            isOverlapping ? "bg-gradient-to-b from-amber-500 to-amber-600" : "bg-[#0E4A8A]"
                          }`}
                          aria-hidden
                        />
                        {isOverlapping && (
                          <span className="absolute right-2 top-2 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-amber-400/20 text-amber-800 text-[9px] font-semibold">
                            <Layers className="w-3 h-3" strokeWidth={2.5} />
                            متداخل
                          </span>
                        )}
                        <div className={`flex h-full flex-col justify-between gap-1 overflow-visible ${isOverlapping ? "pt-5" : ""}`}>
                          <p className="w-full min-w-0 text-[13px] font-bold text-[#0F172A] leading-snug break-words m-0" dir="rtl">
                            {event.title || "بدون عنوان"}
                          </p>
                          <div className="text-[10px] text-[#64748B] leading-none shrink-0 font-medium" dir="rtl">
                            {formatTimeShort(event.start)}{event.end ? ` – ${formatTimeShort(event.end)}` : ""}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </section>
        </div>
      </div>

      <BottomNavigation active="calendar" />
    </div>
  );
}

export default function DayCalendarPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gradient-to-b from-[#F0F4F8] to-[#E8EEF5] flex items-center justify-center" dir="rtl">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#E2E8F0] border-t-[#0E4A8A]" />
      </div>
    }>
      <DayCalendarPageContent />
    </Suspense>
  );
}

