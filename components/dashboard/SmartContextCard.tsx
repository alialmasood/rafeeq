"use client";

import Link from "next/link";
import { Moon, Sun } from "lucide-react";

type TimePeriod = "morning" | "afternoon" | "evening" | "night";

/** إحصائيات من البيانات الفعلية لبطاقة السياق */
export interface SmartContextStats {
  /** عدد مهام اليوم */
  todayTotal: number;
  /** عدد مهام اليوم المكتملة */
  completedToday: number;
  /** وقت أول اجتماع/موعد اليوم (نص للعرض، مثل "11 ص") أو null */
  firstMeetingTime: string | null;
}

interface SmartContextCardProps {
  className?: string;
  /** إحصائيات من البيانات — إن لم تُمرَّر يُعرض نص افتراضي */
  stats?: SmartContextStats | null;
  loading?: boolean;
  /** عند التوفير: زر الإجراء يفتح فورم إنشاء مهمة بدل الانتقال لصفحة المهام */
  onAddTask?: () => void;
}

function getTimePeriod(hour: number): TimePeriod {
  if (hour >= 5 && hour <= 11) return "morning";
  if (hour >= 12 && hour <= 17) return "afternoon";
  if (hour >= 18 && hour <= 23) return "evening";
  return "night";
}

function getMessages(period: TimePeriod, hasTasksToday: boolean) {
  if (!hasTasksToday) {
    switch (period) {
      case "morning":
        return { title: "صباح الخير يا علي", subtitle: "لا مهام أو مواعيد اليوم — أضف ما تريد" };
      case "afternoon":
        return { title: "كيف يسير يومك؟", subtitle: "لا مهام أو مواعيد اليوم — يومك خالٍ حاليًا" };
      case "evening":
        return { title: "أحسنت العمل اليوم", subtitle: "لم تكن لديك مهام مجدولة اليوم" };
      case "night":
      default:
        return { title: "حان وقت الراحة", subtitle: "يمكنك مراجعة يومك أو إضافة مهام للغد" };
    }
  }
  switch (period) {
    case "morning":
      return { title: "صباح الخير يا علي", subtitle: "لنبدأ يومًا مثمرًا" };
    case "afternoon":
      return { title: "كيف يسير يومك؟", subtitle: "تبقى لديك بعض المهام" };
    case "evening":
      return { title: "أحسنت العمل اليوم", subtitle: "إليك ملخص إنجازاتك" };
    case "night":
    default:
      return { title: "حان وقت الراحة", subtitle: "يمكنك مراجعة يومك" };
  }
}

function getCtaLabel(period: TimePeriod, hasTasksToday: boolean): string | null {
  if (!hasTasksToday) return "أضف مهمة";
  switch (period) {
    case "morning":
      return "ابدأ أول مهمة";
    case "afternoon":
      return "استكمل مهامك";
    case "evening":
      return "راجع إنجازات اليوم";
    case "night":
    default:
      return null;
  }
}

export function SmartContextCard({
  className = "",
  stats,
  loading = false,
  onAddTask,
}: SmartContextCardProps) {
  const hour = new Date().getHours();
  const period = getTimePeriod(hour);
  const todayTotal = stats?.todayTotal ?? 0;
  const completedToday = stats?.completedToday ?? 0;
  const firstMeetingTime = stats?.firstMeetingTime ?? null;
  const hasTasksToday = todayTotal > 0;

  const { title, subtitle } = getMessages(period, hasTasksToday);
  const ctaLabel = getCtaLabel(period, hasTasksToday);

  const isDaytime = period === "morning" || period === "afternoon";
  const baseCardClasses =
    "rounded-3xl p-6 shadow-xl border text-white transition-all duration-300 active:scale-[0.98]";
  const backgroundClasses = isDaytime
    ? "bg-gradient-to-br from-[#0E4A8A] to-[#43C0D9]"
    : "bg-gradient-to-br from-[#22324A] to-[#314763]";

  /** عند وجود مهام: سطر الملخص + سطر أول اجتماع. عند عدم وجود مهام: سطر تشجيعي واحد فقط */
  const tasksLine = hasTasksToday
    ? `اليوم لديك ${todayTotal} ${todayTotal === 1 ? "مهمة" : "مهام"}، أنجزت منها ${completedToday}`
    : "أضف مهامًا أو مواعيد لتنظيم يومك";
  const meetingLine =
    hasTasksToday && firstMeetingTime != null && firstMeetingTime !== ""
      ? `أول اجتماع الساعة ${firstMeetingTime}`
      : null;

  if (loading) {
    return (
      <section
        aria-label="بطاقة سياق ذكي"
        className={`${baseCardClasses} ${backgroundClasses} animate-pulse ${className}`}
      >
        <div className="space-y-3 text-right">
          <div className="h-5 w-40 rounded bg-white/20" />
          <div className="h-3 w-28 rounded bg-white/15" />
          <div className="mt-2 space-y-1">
            <div className="h-3 w-48 rounded bg-white/15" />
            <div className="h-3 w-32 rounded bg-white/15" />
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label="بطاقة سياق ذكي"
      className={`${baseCardClasses} ${backgroundClasses} animate-fadeIn ${className}`}
      data-period={period}
      data-hour={hour}
    >
      <div className="space-y-3 text-right">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-0.5">
            <p className="text-base font-bold text-white">{title}</p>
            <p className="text-xs text-white/70">{subtitle}</p>
          </div>

          {(period === "morning" || period === "afternoon") && (
            <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-white/15">
              <Sun className="h-5 w-5 text-yellow-200" aria-hidden />
            </div>
          )}

          {(period === "evening" || period === "night") && (
            <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-white/15">
              <Moon className="h-5 w-5 text-sky-100" aria-hidden />
            </div>
          )}
        </div>

        <div className="mt-2 space-y-0.5 text-[11px] leading-relaxed text-white/65">
          <p>{tasksLine}</p>
          {meetingLine && <p>{meetingLine}</p>}
        </div>

        {ctaLabel && (
          onAddTask ? (
            <button
              type="button"
              onClick={onAddTask}
              className="mt-3 inline-flex items-center justify-center rounded-2xl bg-white/10 px-4 py-2 text-xs font-medium text-white border border-white/10 transition active:scale-[0.98] hover:bg-white/15"
            >
              {ctaLabel}
            </button>
          ) : (
            <Link
              href="/dashboard/tasks"
              className="mt-3 inline-flex items-center justify-center rounded-2xl bg-white/10 px-4 py-2 text-xs font-medium text-white border border-white/10 transition active:scale-[0.98] hover:bg-white/15"
            >
              {ctaLabel}
            </Link>
          )
        )}
      </div>
    </section>
  );
}

