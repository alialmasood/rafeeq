"use client";

import Link from "next/link";
import { useCountUp } from "@/lib/useCountUp";

export interface WelcomeCardStats {
  /** عدد مهام اليوم */
  todayTasks: number;
  /** عدد المواعيد/الاجتماعات اليوم */
  meetingsToday: number;
  /** عدد المهام ذات التذكير */
  remindersCount: number;
  /** عدد مهام اليوم المكتملة */
  completedToday: number;
}

const DEFAULT_STATS: WelcomeCardStats = {
  todayTasks: 0,
  meetingsToday: 0,
  remindersCount: 0,
  completedToday: 0,
};

export interface WelcomeCardProps {
  /** إحصائيات من البيانات الفعلية — إن لم تُمرَّر تُستخدم أصفار */
  stats?: WelcomeCardStats | null;
  loading?: boolean;
  /** عند التوفير: زر إضافة مهمة يفتح الفورم بدل الانتقال لصفحة المهام */
  onAddTask?: () => void;
}

export function WelcomeCard({ stats = DEFAULT_STATS, loading = false, onAddTask }: WelcomeCardProps) {
  const s = stats ?? DEFAULT_STATS;
  const tasks = useCountUp(s.todayTasks, 600);
  const meetings = useCountUp(s.meetingsToday, 600);
  const reminders = useCountUp(s.remindersCount, 600);
  const completed = useCountUp(s.completedToday, 600);
  const totalPlanned = useCountUp(s.todayTasks + s.completedToday, 600);
  const totalTodayPlanned = s.todayTasks + s.completedToday;
  const progressPercent =
    totalTodayPlanned > 0 ? Math.round((s.completedToday / totalTodayPlanned) * 100) : 0;

  const meetingWord =
    s.meetingsToday === 0 ? "" : s.meetingsToday === 1 ? "موعد مهم" : s.meetingsToday === 2 ? "موعدين مهمين" : "مواعيد مهمة";
  const summaryText =
    s.todayTasks > 0 || s.meetingsToday > 0
      ? `لديك اليوم ${s.todayTasks} ${s.todayTasks === 1 ? "مهمة" : "مهام"}${s.meetingsToday > 0 ? ` و${meetingWord}` : ""}`
      : "لا توجد مهام أو مواعيد اليوم";

  if (loading) {
    return (
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0E4A8A] via-[#2C6DA4] to-[#43C0D9] p-6 text-right text-white shadow-xl animate-pulse">
        <div className="h-8 w-48 rounded bg-white/20" />
        <div className="mt-2 h-4 w-64 rounded bg-white/15" />
        <div className="mt-4 flex gap-2">
          {[1, 2, 3].map((i) => (
            <div key={i} className="flex-1 rounded-xl bg-white/16 h-16" />
          ))}
        </div>
        <div className="mt-4 rounded-xl bg-white/15 h-20" />
        <div className="mt-4 h-10 w-32 rounded-full bg-white/20" />
      </section>
    );
  }

  return (
    <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0E4A8A] via-[#2C6DA4] to-[#43C0D9] p-6 text-right text-white shadow-xl transition-transform duration-200 hover:scale-[1.02] active:scale-[0.98] animate-fadeIn">
      <div>
        <h2 className="text-2xl font-bold">ابدأ يومك بثقة</h2>
        <p className="mt-1 text-sm font-medium text-white/90">{summaryText}</p>
      </div>

      <div className="mt-4 flex gap-2">
        <div className="flex-1 rounded-xl bg-white/16 px-4 py-3 backdrop-blur-sm">
          <p className="text-[11px] font-medium opacity-80">مهام اليوم</p>
          <p className="mt-1 text-sm font-semibold">{tasks} {s.todayTasks === 1 ? "مهمة" : "مهام"}</p>
        </div>
        <div className="flex-1 rounded-xl bg-white/16 px-4 py-3 backdrop-blur-sm">
          <p className="text-[11px] font-medium opacity-80">مواعيد</p>
          <p className="mt-1 text-sm font-semibold">{meetings} {s.meetingsToday === 1 ? "موعد" : "مواعيد"}</p>
        </div>
        <div className="flex-1 rounded-xl bg-white/16 px-4 py-3 backdrop-blur-sm">
          <p className="text-[11px] font-medium opacity-80">تذكيرات</p>
          <p className="mt-1 text-sm font-semibold">{reminders}</p>
        </div>
      </div>

      {/* شريط تقدم اليوم */}
      <div className="mt-4 rounded-xl bg-white/15 px-4 py-3 backdrop-blur-sm">
        <p className="text-xs font-semibold text-white">
          أنجزت {progressPercent}% من يومك
        </p>
        <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white/20">
          <div
            className="h-full rounded-full bg-white/75 transition-all duration-500 ease-out"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
        <p className="mt-1.5 text-xs font-semibold text-white/95">
          {completed} من {totalPlanned} مهام مكتملة
        </p>
      </div>

      <div className="mt-4">
        {onAddTask ? (
          <button
            type="button"
            onClick={onAddTask}
            className="inline-flex items-center justify-center rounded-full bg-white px-6 py-2.5 text-sm font-semibold text-[#0E4A8A] shadow-md transition-shadow duration-200 hover:shadow-lg active:scale-[0.98]"
          >
            إضافة مهمة
          </button>
        ) : (
          <Link
            href="/dashboard/tasks"
            className="inline-flex items-center justify-center rounded-full bg-white px-6 py-2.5 text-sm font-semibold text-[#0E4A8A] shadow-md transition-shadow duration-200 hover:shadow-lg"
          >
            إضافة مهمة
          </Link>
        )}
      </div>
    </section>
  );
}
