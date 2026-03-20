"use client";

import { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, AlertCircle, Calendar, CalendarDays } from "lucide-react";
import Link from "next/link";
import { getCurrentUserId } from "@/lib/auth-client";
import { toCalendarEvent } from "@/lib/calendar-utils";
import { buildOverlapClusters } from "@/lib/day-view-overlap";

type TaskLite = {
  id?: string;
  title?: string;
  dueDate?: string | null;
  dueTime?: string | null;
  status?: string;
};

const WEEKDAYS = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
const WEEKDAYS_MOBILE = ["أح", "إث", "ثل", "أر", "خم", "جم", "سب"];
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

function dateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

type CalendarCell = {
  date: Date;
  inCurrentMonth: boolean;
};

function monthCells(year: number, month: number): CalendarCell[] {
  const firstDay = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const startPad = firstDay.getDay();
  const cells: CalendarCell[] = [];

  const prevMonthDays = new Date(year, month, 0).getDate();
  for (let i = startPad - 1; i >= 0; i--) {
    cells.push({
      date: new Date(year, month - 1, prevMonthDays - i),
      inCurrentMonth: false,
    });
  }

  for (let d = 1; d <= daysInMonth; d++) {
    cells.push({
      date: new Date(year, month, d),
      inCurrentMonth: true,
    });
  }

  const targetLength = cells.length <= 35 ? 35 : 42;
  let nextMonthDay = 1;
  while (cells.length < targetLength) {
    cells.push({
      date: new Date(year, month + 1, nextMonthDay++),
      inCurrentMonth: false,
    });
  }
  return cells;
}

function formatTaskTime(time?: string | null): string {
  if (!time) return "";
  const raw = time.slice(0, 5);
  const [hStr, mStr] = raw.split(":");
  const h = Number(hStr);
  const m = Number(mStr);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return "";
  if (h < 12) return `${h}:${String(m).padStart(2, "0")} ص`;
  if (h === 12) return `12:${String(m).padStart(2, "0")} م`;
  return `${h - 12}:${String(m).padStart(2, "0")} م`;
}

export function CalendarPageContent() {
  const [cursor, setCursor] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedDate, setSelectedDate] = useState(() => new Date());
  const [tasks, setTasks] = useState<TaskLite[]>([]);
  const userId = getCurrentUserId();

  useEffect(() => {
    if (!userId) {
      setTasks([]);
      return;
    }

    let cancelled = false;
    const load = async () => {
      try {
        const res = await fetch("/api/tasks", { headers: { "X-User-Id": userId } });
        const data = await res.json();
        if (!cancelled && data?.ok && Array.isArray(data.tasks)) {
          setTasks(data.tasks);
        }
      } catch {
        if (!cancelled) setTasks([]);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [userId]);

  const countsByDate = useMemo(() => {
    const map = new Map<string, number>();
    for (const task of tasks) {
      if (!task?.dueDate) continue;
      if (task.status === "archived") continue;
      const key = task.dueDate.slice(0, 10);
      map.set(key, (map.get(key) ?? 0) + 1);
    }
    return map;
  }, [tasks]);

  /** مهام الشهر المعروض */
  const monthTasksCount = useMemo(() => {
    const year = cursor.getFullYear();
    const month = cursor.getMonth();
    return tasks.filter((t) => {
      if (!t?.dueDate || t.status === "archived") return false;
      const [y, m] = t.dueDate.slice(0, 10).split("-").map(Number);
      return y === year && m === month + 1;
    }).length;
  }, [tasks, cursor]);

  /** مهام أسبوع اليوم المحدد (أحد–سبت) */
  const weekTasksCount = useMemo(() => {
    const d = new Date(selectedDate);
    const day = d.getDay();
    const start = new Date(d);
    start.setDate(d.getDate() - day);
    start.setHours(0, 0, 0, 0);
    const end = new Date(start);
    end.setDate(start.getDate() + 6);
    end.setHours(23, 59, 59, 999);
    const startKey = dateKey(start);
    const endKey = dateKey(end);
    return tasks.filter((t) => {
      if (!t?.dueDate || t.status === "archived") return false;
      const key = t.dueDate.slice(0, 10);
      return key >= startKey && key <= endKey;
    }).length;
  }, [tasks, selectedDate]);

  const cells = useMemo(() => monthCells(cursor.getFullYear(), cursor.getMonth()), [cursor]);
  const today = new Date();
  const todayKey = dateKey(today);
  const selectedKey = dateKey(selectedDate);
  const selectedTasks = useMemo(() => {
    return tasks
      .filter((task) => task?.dueDate?.slice(0, 10) === selectedKey && task.status !== "archived")
      .sort((a, b) => (a.dueTime ?? "99:99").localeCompare(b.dueTime ?? "99:99"));
  }, [tasks, selectedKey]);
  const selectedDateLabel = `${WEEKDAYS[selectedDate.getDay()]} ${selectedDate.getDate()} ${MONTHS[selectedDate.getMonth()]}`;
  const selectedTasksCount = selectedTasks.length;

  /** تحويل مهام اليوم إلى أحداث وتحليل التداخلات */
  const overlapClusters = useMemo(() => {
    const events = selectedTasks
      .filter((t) => t?.dueDate && t?.id)
      .map((t) =>
        toCalendarEvent(
          t.id!,
          t.title || "بدون عنوان",
          t.dueDate!,
          t.dueTime ?? undefined,
          { type: "task", status: t.status ?? "active" }
        )
      );
    return buildOverlapClusters(events).filter((c) => c.length > 1);
  }, [selectedTasks]);

  const dayHint = useMemo(() => {
    if (selectedTasksCount === 0) {
      return {
        title: "✨ يومك فارغ",
        text: "يمكنك إضافة مهمة أو استراحة",
      };
    }
    if (selectedTasksCount <= 2) {
      return {
        title: "💡 لديك وقت متاح",
        text: "يمكنك إضافة مهمة قصيرة",
      };
    }
    if (selectedTasksCount > 4) {
      return {
        title: "⚠️ يوم مزدحم",
        text: "نقترح إعادة جدولة بعض المهام",
      };
    }
    return null;
  }, [selectedTasksCount]);

  return (
    <section className="w-full rounded-3xl border border-[#E2E8F0] bg-white p-3 sm:p-5" dir="rtl">
      {/* بطاقات إحصائية */}
      <div className="mb-5 grid grid-cols-2 gap-3 sm:gap-4">
        <div className="rounded-2xl border border-[#E8EEF5] bg-gradient-to-br from-[#F8FAFC] to-[#F1F5F9] p-3 sm:p-4">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0E4A8A]/10 text-[#0E4A8A]">
              <Calendar className="h-4 w-4" strokeWidth={2} />
            </div>
            <span className="text-[12px] font-medium text-[#64748B]">المهام خلال الشهر</span>
          </div>
          <p className="mt-2 text-[22px] sm:text-[24px] font-bold text-[#0F172A] tabular-nums">
            {monthTasksCount}
          </p>
          <p className="mt-0.5 text-[11px] text-[#94A3B8]">
            {MONTHS[cursor.getMonth()]} {cursor.getFullYear()}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E8EEF5] bg-gradient-to-br from-[#F0F9FF] to-[#E0F2FE] p-3 sm:p-4">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0E4A8A]/15 text-[#0E4A8A]">
              <CalendarDays className="h-4 w-4" strokeWidth={2} />
            </div>
            <span className="text-[12px] font-medium text-[#64748B]">المهام خلال الأسبوع</span>
          </div>
          <p className="mt-2 text-[22px] sm:text-[24px] font-bold text-[#0F172A] tabular-nums">
            {weekTasksCount}
          </p>
          <p className="mt-0.5 text-[11px] text-[#94A3B8]">
            أسبوع {selectedDate.getDate()} {MONTHS[selectedDate.getMonth()]}
          </p>
        </div>
      </div>

      <header className="mb-5">
        <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => setCursor((d) => new Date(d.getFullYear(), d.getMonth() + 1, 1))}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E5EAF1] bg-white text-[#64748B] hover:bg-[#F8FAFC] active:scale-95 transition-all duration-150"
          aria-label="الشهر التالي"
        >
          <ChevronRight className="h-3.5 w-3.5" />
        </button>

        <h2 className="text-[20px] sm:text-[22px] font-semibold tracking-tight text-[#0F172A]">
          {MONTHS[cursor.getMonth()]} {cursor.getFullYear()}
        </h2>

        <button
          type="button"
          onClick={() => setCursor((d) => new Date(d.getFullYear(), d.getMonth() - 1, 1))}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E5EAF1] bg-white text-[#64748B] hover:bg-[#F8FAFC] active:scale-95 transition-all duration-150"
          aria-label="الشهر السابق"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
        </button>
        </div>
        <div className="mt-3 h-px w-full bg-gradient-to-l from-transparent via-[#E2E8F0] to-transparent" />
      </header>

      <div className="mb-2.5 grid grid-cols-7 gap-1 sm:gap-2">
        {WEEKDAYS.map((d, i) => (
          <div key={d} className="py-1 text-center text-[11px] sm:text-[12px] font-medium text-[#94A3B8]">
            <span className="sm:hidden">{WEEKDAYS_MOBILE[i]}</span>
            <span className="hidden sm:inline">{d}</span>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1 sm:gap-2.5">
        {cells.map((cell) => {
          const day = cell.date;
          const key = dateKey(day);
          const totalTasks = countsByDate.get(key) ?? 0;
          const isToday = key === todayKey;
          const isSelected = key === selectedKey;
          const isOutside = !cell.inCurrentMonth;
          const dayDensityClass =
            totalTasks === 0
              ? "bg-[#FCFDFE]"
              : totalTasks <= 2
                ? "bg-[#F5FBF7]"
                : totalTasks <= 4
                  ? "bg-[#FFFCF2]"
                  : "bg-[#F4F8FF]";

          return (
            <button
              key={key}
              type="button"
              onClick={() => setSelectedDate(day)}
              className={`w-full min-w-0 aspect-square rounded-xl sm:rounded-2xl border p-1.5 sm:p-2.5 flex flex-col items-center justify-between ${
                isSelected
                  ? "border-[#BFDBFE] bg-[#F5F9FF]"
                  : isOutside
                    ? "border-[#F5F7FA] bg-[#FCFDFF] hover:bg-[#F9FBFE]"
                  : isToday
                      ? "border-[#DBEAFE] bg-[#F8FBFF] hover:bg-[#F1F6FF]"
                      : `border-[#EEF2F7] ${dayDensityClass} hover:bg-[#F8FAFC]`
              } active:scale-[0.98] transition-all duration-150`}
              aria-label={`اختيار يوم ${day.getDate()}`}
            >
              <div className="w-full flex justify-end">
                <span
                  className={`text-[13px] sm:text-[14px] ${
                    isSelected
                      ? "font-semibold text-[#1D4ED8]"
                      : isToday
                        ? "font-semibold text-[#0E4A8A]"
                        : isOutside
                          ? "font-medium text-[#B6C2D2]"
                          : "font-semibold text-[#0F172A]"
                  }`}
                >
                  {day.getDate()}
                </span>
              </div>

              <div className="w-full flex items-center justify-center gap-1.5">
                {totalTasks > 3 ? (
                  <>
                    <span className={`h-1.5 w-1.5 sm:h-2 sm:w-2 rounded-full ${isOutside ? "bg-[#D6DEE8]" : "bg-[#0E4A8A]/75"}`} />
                    <span className={`h-1.5 w-1.5 sm:h-2 sm:w-2 rounded-full ${isOutside ? "bg-[#D6DEE8]" : "bg-[#0E4A8A]/75"}`} />
                    <span className={`text-[10px] font-medium ${isOutside ? "text-[#B6C2D2]" : "text-[#64748B]"}`}>
                      +{totalTasks - 2}
                    </span>
                  </>
                ) : (
                  Array.from({ length: totalTasks }).map((_, i) => (
                    <span
                      key={i}
                      className={`h-1.5 w-1.5 sm:h-2 sm:w-2 rounded-full ${isOutside ? "bg-[#D6DEE8]" : "bg-[#0E4A8A]/75"}`}
                    />
                  ))
                )}
              </div>
            </button>
          );
        })}
      </div>

      <section className="mt-8 sm:mt-5 rounded-2xl border border-[#EAF0F6] bg-[#FCFDFE] p-4 sm:p-5">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-[14px] font-semibold text-[#334155]">تفاصيل اليوم</h3>
          <Link
            href={`/dashboard/calendar/day?date=${selectedKey}`}
            className="text-[12px] font-semibold text-[#0E4A8A] hover:text-[#0c3d73] transition-colors"
          >
            عرض الجدول الكامل →
          </Link>
        </div>
        <p className="mt-1 text-[13px] font-medium text-[#0F172A]">📅 {selectedDateLabel}</p>

        {dayHint && (
          <div className="mt-3 rounded-xl border border-[#E8EEF5] bg-[#F8FAFC] px-3 py-2.5">
            <p className="text-[12px] font-medium text-[#475569]">{dayHint.title}</p>
            <p className="mt-0.5 text-[12px] text-[#94A3B8]">{dayHint.text}</p>
          </div>
        )}

        {selectedTasks.length === 0 ? (
          <p className="mt-3 text-[13px] text-[#94A3B8]">لا توجد مهام لهذا اليوم</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {selectedTasks.map((task, index) => (
              <li key={task.id ?? `${selectedKey}-${index}`} className="text-[13px] text-[#334155]">
                • {task.title || "مهمة بدون عنوان"}
                {task.dueTime ? ` - ${formatTaskTime(task.dueTime)}` : ""}
              </li>
            ))}
          </ul>
        )}
      </section>

      {overlapClusters.length > 0 && (
        <section className="mt-4 rounded-2xl border border-amber-200/60 bg-amber-50/40 p-4 sm:p-5">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 text-amber-600 shrink-0" strokeWidth={2} />
            <h3 className="text-[14px] font-semibold text-amber-900">الأوقات المتداخلة</h3>
          </div>
          <p className="mt-1.5 text-[12px] text-amber-800/90">
            توجد مهام متداخلة في وقتها — يمكنك مراجعة اليوم كاملًا لتفاصيل الجدولة.
          </p>
          <ul className="mt-3 space-y-2">
            {overlapClusters.map((cluster, i) => (
              <li
                key={i}
                className="rounded-xl border border-amber-300/50 bg-white/70 px-3 py-2.5 text-[13px] text-amber-900"
              >
                <span className="font-medium">
                  {cluster.map((e) => e.title).join(" · ")}
                </span>
                <span className="mr-2 text-[11px] text-amber-700">
                  ({cluster.length} مهام في وقت واحد)
                </span>
              </li>
            ))}
          </ul>
          <Link
            href={`/dashboard/calendar/day?date=${selectedKey}`}
            className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-amber-500/20 px-3 py-1.5 text-[12px] font-semibold text-amber-800 hover:bg-amber-500/30 transition-colors"
          >
            عرض الجدول الكامل →
          </Link>
        </section>
      )}
    </section>
  );
}
