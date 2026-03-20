"use client";

/** إحصائيات ملخص اليوم من البيانات الفعلية */
export interface DailyInsightStats {
  /** عدد مهام اليوم الإجمالي */
  todayTotal: number;
  /** عدد مهام اليوم المكتملة */
  completedToday: number;
  /** وقت أول مهمة اليوم (عرض مثل "11 ص") أو null */
  firstTaskTime: string | null;
}

interface DailyInsightCardProps {
  /** إحصائيات من البيانات — إن لم تُمرَّر يُعرض قيم افتراضية */
  stats?: DailyInsightStats | null;
  loading?: boolean;
}

/** تنسيق وقت "HH:mm" إلى "X ص" أو "X م" */
function formatTimeShort(timeStr: string | null | undefined): string {
  if (!timeStr || !/^\d{1,2}:\d{2}$/.test(timeStr)) return "";
  const [h, m] = timeStr.split(":").map(Number);
  if (h === 0) return `12:${String(m).padStart(2, "0")} ص`;
  if (h === 12) return m === 0 ? "12 م" : `12:${String(m).padStart(2, "0")} م`;
  if (h < 12) return m === 0 ? `${h} ص` : `${h}:${String(m).padStart(2, "0")} ص`;
  return m === 0 ? `${h - 12} م` : `${h - 12}:${String(m).padStart(2, "0")} م`;
}

export function DailyInsightCard({ stats, loading = false }: DailyInsightCardProps) {
  const total = stats?.todayTotal ?? 0;
  const completed = stats?.completedToday ?? 0;
  const firstTime = stats?.firstTaskTime ? formatTimeShort(stats.firstTaskTime) : null;

  const summaryLine =
    total > 0
      ? `أنجزت ${completed} من ${total} ${total === 1 ? "مهمة" : "مهام"}`
      : "لا مهام مجدولة اليوم";
  const subLine =
    total > 0 && firstTime
      ? `أول مهمة مجدولة: الساعة ${firstTime}`
      : total > 0
        ? "أكمل مهامك لرؤية التقدم"
        : "أضف مهامًا لبدء التتبع";

  if (loading) {
    return (
      <section
        aria-label="ملخص اليوم"
        className="rounded-2xl border border-[#E7ECF3] bg-white p-5 shadow-sm text-right animate-pulse"
      >
        <div className="h-3 w-20 rounded bg-[#E7ECF3]" />
        <div className="mt-2 h-5 w-32 rounded bg-[#E7ECF3]" />
        <div className="mt-1 h-4 w-40 rounded bg-[#E7ECF3]" />
      </section>
    );
  }

  return (
    <section
      aria-label="ملخص اليوم"
      className="rounded-2xl border border-[#E7ECF3] bg-white p-5 shadow-sm text-right transition-transform duration-200 hover:scale-[1.01] active:scale-[0.99] animate-fadeIn"
    >
      <h3 className="text-xs font-semibold uppercase tracking-wide text-[#94A3B8]">
        ملخص اليوم
      </h3>
      <p className="mt-2 text-base font-semibold text-[#15314B]">
        {summaryLine}
      </p>
      <p className="mt-1 text-sm text-[#94A3B8]">
        {subLine}
      </p>
    </section>
  );
}
