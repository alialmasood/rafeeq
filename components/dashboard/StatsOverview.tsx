"use client";

import { useCountUp } from "@/lib/useCountUp";

export interface StatItem {
  label: string;
  value: number;
  hint: string;
}

const DEFAULT_STATS: StatItem[] = [
  { label: "مهام اليوم", value: 0, hint: "مهام في قائمة اليوم" },
  { label: "الاجتماعات", value: 0, hint: "اجتماعات مجدولة اليوم" },
  { label: "الملاحظات", value: 0, hint: "مهام لها ملاحظات" },
  { label: "المكتمل", value: 0, hint: "مهام مكتملة" },
];

function AnimatedStat({
  label,
  value,
  hint,
}: {
  label: string;
  value: number;
  hint: string;
}) {
  const count = useCountUp(value, 600);
  return (
    <div
      className="flex h-full flex-col justify-between rounded-2xl border border-[#E7ECF3] bg-white p-4 shadow-sm transition-transform duration-200 hover:scale-[1.02] active:scale-[0.98] hover:shadow-md animate-fadeIn"
    >
      <p className="text-sm font-medium text-[#64748B]">{label}</p>
      <p className="text-3xl font-bold text-[#15314B]">{count}</p>
      <p className="text-sm text-[#94A3B8]">{hint}</p>
    </div>
  );
}

export interface StatsOverviewProps {
  /** إحصائيات محسوبة من البيانات الفعلية — إن لم تُمرَّر تُستخدم القيم الافتراضية (0) */
  stats?: StatItem[];
  loading?: boolean;
}

export function StatsOverview({ stats = DEFAULT_STATS, loading = false }: StatsOverviewProps) {
  const items = stats.length > 0 ? stats : DEFAULT_STATS;

  if (loading) {
    return (
      <section aria-label="نظرة عامة على الإحصائيات">
        <div className="grid h-[260px] grid-cols-2 grid-rows-2 gap-3">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="flex h-full flex-col justify-between rounded-2xl border border-[#E7ECF3] bg-white p-4 shadow-sm animate-pulse"
              aria-hidden
            >
              <div className="h-4 w-24 rounded bg-[#E7ECF3]" />
              <div className="h-8 w-12 rounded bg-[#E7ECF3]" />
              <div className="h-3 w-20 rounded bg-[#E7ECF3]" />
            </div>
          ))}
        </div>
      </section>
    );
  }

  return (
    <section aria-label="نظرة عامة على الإحصائيات">
      <div className="grid h-[260px] grid-cols-2 grid-rows-2 gap-3">
        {items.map((item) => (
          <AnimatedStat
            key={item.label}
            label={item.label}
            value={item.value}
            hint={item.hint}
          />
        ))}
      </div>
    </section>
  );
}
