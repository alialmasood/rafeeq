"use client";

export interface ScheduleItem {
  id: string;
  /** وقت المهمة بصيغة "HH:mm" أو فارغ للمهام دون وقت */
  time: string;
  label: string;
}

interface TodayScheduleProps {
  /** عناصر الجدول من البيانات الفعلية — إن لم تُمرَّر يُعرض جدول فارغ أو تحميل */
  items?: ScheduleItem[];
  loading?: boolean;
}

/** تنسيق وقت من "09:00" إلى "9:00" للعرض */
function formatTimeDisplay(timeStr: string | null | undefined): string {
  if (!timeStr || !/^\d{1,2}:\d{2}$/.test(timeStr)) return "—";
  const [h, m] = timeStr.split(":").map(Number);
  return `${h}:${String(m).padStart(2, "0")}`;
}

export function TodaySchedule({ items = [], loading = false }: TodayScheduleProps) {
  const hasItems = items.length > 0;

  return (
    <section aria-label="جدول اليوم" className="space-y-3">
      <h2 className="text-sm font-semibold text-[#15314B]">جدول اليوم</h2>

      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="flex items-center gap-3 animate-pulse">
              <span className="h-5 w-12 rounded bg-[#E7ECF3]" />
              <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#E7ECF3]" />
              <span className="h-4 flex-1 max-w-[12rem] rounded bg-[#E7ECF3]" />
            </div>
          ))}
        </div>
      ) : !hasItems ? (
        <div className="rounded-2xl border border-[#E7ECF3] bg-white/60 py-6 text-center">
          <p className="text-sm text-[#6C7A89]">لا مهام مجدولة اليوم</p>
          <p className="mt-1 text-xs text-[#94A3B8]">المهام المحددة لليوم ستظهر هنا</p>
        </div>
      ) : (
        <div className="space-y-4">
          {items.map((item) => (
            <div key={item.id} className="flex items-center gap-3">
              <span className="text-base font-semibold text-[#15314B] tabular-nums min-w-[3rem]">
                {formatTimeDisplay(item.time)}
              </span>
              <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#0E4A8A]" />
              <p className="text-sm font-medium text-[#15314B] min-w-0 truncate">
                {item.label}
              </p>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}


