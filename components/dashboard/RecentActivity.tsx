"use client";

export interface ActivityItem {
  id: string;
  title: string;
  meta: string;
}

interface RecentActivityProps {
  /** عناصر النشاط من البيانات الفعلية — إن لم تُمرَّر يُعرض قائمة فارغة أو تحميل */
  items?: ActivityItem[];
  loading?: boolean;
}

export function RecentActivity({ items = [], loading = false }: RecentActivityProps) {
  const hasItems = items.length > 0;

  return (
    <section aria-label="النشاط الأخير" className="space-y-3">
      <h2 className="text-sm font-semibold text-[#15314B]">النشاط الأخير</h2>

      {loading ? (
        <div className="space-y-2">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="flex items-center gap-3 rounded-xl border border-[#E7ECF3] bg-white p-3 animate-pulse"
            >
              <div className="h-7 w-7 shrink-0 rounded-full bg-[#E7ECF3]" />
              <div className="flex-1 min-w-0 space-y-1">
                <div className="h-4 w-32 rounded bg-[#E7ECF3]" />
                <div className="h-3 w-20 rounded bg-[#E7ECF3]" />
              </div>
            </div>
          ))}
        </div>
      ) : !hasItems ? (
        <div className="rounded-2xl border border-[#E7ECF3] bg-white/60 py-6 text-center">
          <p className="text-sm text-[#6C7A89]">لا يوجد نشاط بعد</p>
          <p className="mt-1 text-xs text-[#94A3B8]">إنشاء أو تعديل المهام سيظهر هنا</p>
        </div>
      ) : (
        <div className="space-y-2">
          {items.map((item) => (
            <div
              key={item.id}
              className="flex items-center gap-3 rounded-xl border border-[#E7ECF3] bg-white p-3 shadow-sm transition-transform duration-200 hover:scale-[1.02] active:scale-[0.98] hover:shadow-md animate-fadeIn"
            >
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-cyan-50 text-[#0E4A8A] text-[10px] font-semibold">
                •
              </div>
              <div className="flex-1 min-w-0 text-right">
                <p className="text-sm font-semibold text-[#15314B] truncate">
                  {item.title}
                </p>
                <p className="mt-0.5 text-[11px] font-medium text-[#94A3B8]">
                  {item.meta}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}


