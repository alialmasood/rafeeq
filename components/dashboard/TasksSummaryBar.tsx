"use client";

interface StatCardProps {
  label: string;
  value: number | string;
  accent: "blue" | "amber" | "emerald" | "slate";
  hint?: string;
  progress?: number;
}

const accentStyles = {
  blue: "bg-[#0E4A8A]",
  amber: "bg-amber-500",
  emerald: "bg-emerald-500",
  slate: "bg-[#64748B]",
};

function StatCard({ label, value, accent, hint, progress }: StatCardProps) {
  return (
    <article
      className="relative flex min-h-[88px] min-w-0 w-full max-w-full flex-col rounded-xl bg-white p-3 overflow-hidden shadow-[0_1px_3px_rgba(0,0,0,0.04)]"
      dir="rtl"
    >
      <div
        className={`absolute top-0 right-0 left-0 h-0.5 ${accentStyles[accent]}`}
        aria-hidden
      />
      <p className="text-[13px] font-medium leading-[1.3] text-[var(--text-secondary)] mb-0.5 tracking-wide break-words line-clamp-2">{label}</p>
      <p className="text-[24px] font-bold tracking-tight text-[var(--text-primary)] leading-[1.1] mt-0.5">
        {value}
      </p>
      {hint && (
        <p className="mt-1 text-[12px] font-normal leading-[1.4] text-[var(--text-meta)] break-words line-clamp-2">
          {hint}
        </p>
      )}
      {progress !== undefined && progress >= 0 && (
        <div className="mt-2 h-1.5 w-full min-w-0 rounded-full bg-[#E7ECF3] overflow-hidden">
          <div
            className="h-full rounded-full bg-emerald-400 transition-all duration-300"
            style={{ width: `${Math.min(100, progress)}%` }}
          />
        </div>
      )}
    </article>
  );
}

export interface TasksSummaryStats {
  todayCount: number;
  yesterdayCount: number;
  overdueCount: number;
  inProgressCount: number;
  completedCount: number;
  postponedCount?: number;
  archivedCount?: number;
}

interface TasksSummaryBarProps {
  /** إحصائيات من البيانات الفعلية — إن لم تُمرَّر تُعرض أصفار */
  stats?: TasksSummaryStats | null;
  loading?: boolean;
}

export function TasksSummaryBar({ stats, loading = false }: TasksSummaryBarProps) {
  const today = stats?.todayCount ?? 0;
  const yesterday = stats?.yesterdayCount ?? 0;
  const overdue = stats?.overdueCount ?? 0;
  const inProgress = stats?.inProgressCount ?? 0;
  const completed = stats?.completedCount ?? 0;
  const postponed = stats?.postponedCount ?? 0;
  const archived = stats?.archivedCount ?? 0;

  const diffToday = today - yesterday;
  const diffLabel =
    yesterday > 0
      ? diffToday > 0
        ? `+${diffToday} عن أمس`
        : diffToday < 0
          ? `${diffToday} عن أمس`
          : "مثل أمس"
      : today > 0
        ? "مهام اليوم"
        : undefined;

  const totalTasks = today + overdue + inProgress + completed + postponed;
  const completionProgress = totalTasks > 0 ? Math.round((completed / totalTasks) * 100) : 0;

  if (loading) {
    return (
      <section aria-label="ملخص المهام" className="w-full min-w-0 max-w-full overflow-hidden">
        <div className="grid grid-cols-3 gap-3 w-full min-w-0 max-w-full items-stretch" dir="rtl">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <article
              key={i}
              className="relative flex min-h-[88px] min-w-0 w-full max-w-full flex-col rounded-xl bg-white p-3 overflow-hidden animate-pulse"
              dir="rtl"
            >
              <div className="h-3 w-16 rounded bg-[#E7ECF3]" />
              <div className="mt-2 h-7 w-10 rounded bg-[#E7ECF3]" />
            </article>
          ))}
        </div>
      </section>
    );
  }

  return (
    <section aria-label="ملخص المهام" className="w-full min-w-0 max-w-full overflow-hidden">
      <div className="grid grid-cols-3 gap-3 w-full min-w-0 max-w-full items-stretch" dir="rtl">
        <StatCard
          label="مهام اليوم"
          value={today}
          accent="blue"
          hint={diffLabel}
        />
        <StatCard
          label="قيد التنفيذ"
          value={inProgress}
          accent="slate"
        />
        <StatCard
          label="المتأخرة"
          value={overdue}
          accent="amber"
        />
        <StatCard
          label="المكتملة"
          value={completed}
          accent="emerald"
          progress={completionProgress}
        />
        <StatCard
          label="المؤجلة"
          value={postponed}
          accent="slate"
        />
        <StatCard
          label="المؤرشفة"
          value={archived}
          accent="slate"
          hint="مهام مؤرشفة"
        />
      </div>
    </section>
  );
}
