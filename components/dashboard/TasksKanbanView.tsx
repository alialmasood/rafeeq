"use client";

import { useMemo } from "react";

const KANBAN_COLUMNS: { id: string; title: string }[] = [
  { id: "todo", title: "للتنفيذ" },
  { id: "in_progress", title: "قيد التنفيذ" },
  { id: "done", title: "مكتملة" },
];

const MOCK_KANBAN_TASKS = [
  { id: "1", title: "مراجعة خطة اليوم", status: "in_progress" as const, priority: "medium" },
  { id: "2", title: "اجتماع مع فريق العمل", status: "todo" as const, priority: "high" },
  { id: "3", title: "مكالمة متابعة مع العميل", status: "todo" as const, priority: "low" },
  { id: "4", title: "إنهاء تقرير الربع الأول", status: "in_progress" as const, priority: "high" },
  { id: "5", title: "تحضير عرض التقديم", status: "todo" as const, priority: "medium" },
  { id: "6", title: "تسليم التقرير الشهري", status: "done" as const, priority: "high" },
];

export function TasksKanbanView() {
  const byColumn = useMemo(() => {
    const map: Record<string, typeof MOCK_KANBAN_TASKS> = { todo: [], in_progress: [], done: [] };
    for (const t of MOCK_KANBAN_TASKS) {
      map[t.status].push(t);
    }
    return map;
  }, []);

  return (
    <section aria-label="عرض اللوحات" dir="rtl" className="min-w-0 max-w-full">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 w-full min-w-0 max-w-full">
        {KANBAN_COLUMNS.map((col) => (
          <div
            key={col.id}
            className="min-w-0 w-full rounded-xl bg-[#F8FAFC]/80 p-3 shadow-[0_1px_3px_rgba(0,0,0,0.04)]"
          >
            <h3 className="text-[13px] font-semibold text-[var(--text-secondary)] mb-3 px-1">
              {col.title}
              <span className="mr-2 text-[12px] font-medium text-[var(--text-meta)]">
                ({(byColumn[col.id] ?? []).length})
              </span>
            </h3>
            <div className="space-y-2 min-w-0">
              {(byColumn[col.id] ?? []).map((task) => (
                <div
                  key={task.id}
                  className="rounded-xl bg-white p-3 shadow-[0_1px_3px_rgba(0,0,0,0.04)] transition-shadow hover:shadow-[0_6px_20px_rgba(0,0,0,0.05)] min-w-0 max-w-full overflow-hidden"
                >
                  <p className="text-[16px] font-semibold leading-[1.45] text-[var(--text-primary)] line-clamp-2 break-words">
                    {task.title}
                  </p>
                  <span
                    className={`mt-2 inline-block rounded-full px-2 py-1 text-[12px] font-medium leading-none ${
                      task.priority === "high"
                        ? "bg-amber-50 text-amber-800"
                        : task.priority === "medium"
                          ? "bg-blue-50 text-blue-800"
                          : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {task.priority === "high" ? "عالية" : task.priority === "medium" ? "متوسطة" : "منخفضة"}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
      <p className="mt-3 text-[13px] text-[var(--text-meta)]">
        اسحب البطاقات بين الأعمدة لتغيير الحالة (قريباً).
      </p>
    </section>
  );
}
