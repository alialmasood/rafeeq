"use client";

import { useState } from "react";
import { ChevronRight, ChevronLeft } from "lucide-react";

const WEEKDAYS = ["أحد", "إثنين", "ثلاثاء", "أربعاء", "خميس", "جمعة", "سبت"];
const MOCK_TASKS_BY_DAY: Record<number, string[]> = {
  15: ["مراجعة خطة اليوم", "اجتماع فريق"],
  16: ["مكالمة متابعة"],
  17: ["إنهاء التقرير", "عرض التقديم"],
  20: ["رد على البريد"],
};

function getDaysInMonth(year: number, month: number) {
  const first = new Date(year, month, 1);
  const last = new Date(year, month + 1, 0);
  const days: (number | null)[] = [];
  const startPad = first.getDay();
  for (let i = 0; i < startPad; i++) days.push(null);
  for (let d = 1; d <= last.getDate(); d++) days.push(d);
  return days;
}

const MONTH_NAMES = [
  "يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو",
  "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر",
];

export function TasksCalendarView() {
  const [date, setDate] = useState(() => new Date());
  const year = date.getFullYear();
  const month = date.getMonth();
  const days = getDaysInMonth(year, month);

  const prevMonth = () => setDate(new Date(year, month - 1));
  const nextMonth = () => setDate(new Date(year, month + 1));

  return (
    <section aria-label="عرض التقويم" dir="rtl" className="min-w-0 max-w-full overflow-hidden">
      <div className="rounded-2xl bg-white p-4 shadow-[0_1px_3px_rgba(0,0,0,0.04)] min-w-0 max-w-full">
        <div className="flex items-center justify-between mb-4">
          <button
            type="button"
            onClick={prevMonth}
            aria-label="الشهر السابق"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#6C7A89] hover:bg-[#F1F5F9]"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          <span className="text-[18px] font-semibold leading-[1.4] text-[var(--text-primary)]">
            {MONTH_NAMES[month]} {year}
          </span>
          <button
            type="button"
            onClick={nextMonth}
            aria-label="الشهر التالي"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#6C7A89] hover:bg-[#F1F5F9]"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
        </div>
        <div className="grid grid-cols-7 gap-0.5 mb-2">
          {WEEKDAYS.map((d) => (
            <div
              key={d}
              className="py-1 text-center text-[12px] font-medium text-[var(--text-secondary)]"
            >
              {d}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-0.5">
          {days.map((d, i) => {
            if (d === null) return <div key={`e-${i}`} className="aspect-square" />;
            const tasks = MOCK_TASKS_BY_DAY[d] ?? [];
            const isToday =
              d === new Date().getDate() &&
              month === new Date().getMonth() &&
              year === new Date().getFullYear();
            return (
              <div
                key={d}
                className={`aspect-square rounded-lg flex flex-col items-center justify-center p-0.5 ${
                  isToday ? "bg-[#0E4A8A] text-white" : "bg-[#F8FAFC] hover:bg-[#E7ECF3]"
                }`}
              >
                <span className={`text-[13px] font-medium ${isToday ? "text-white" : "text-[var(--text-primary)]"}`}>
                  {d}
                </span>
                {tasks.length > 0 && (
                  <span className="mt-0.5 flex gap-0.5">
                    {tasks.slice(0, 2).map((_, j) => (
                      <span
                        key={j}
                        className={`h-1 w-1 rounded-full ${isToday ? "bg-white/80" : "bg-[#0E4A8A]/50"}`}
                      />
                    ))}
                  </span>
                )}
              </div>
            );
          })}
        </div>
        <p className="mt-3 text-[13px] text-[var(--text-meta)]">
          انقر على اليوم لعرض المهام المجدولة (قريباً).
        </p>
      </div>
    </section>
  );
}
