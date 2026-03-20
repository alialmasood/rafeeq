"use client";

import { Plus, List, LayoutGrid, CalendarDays } from "lucide-react";

export type TasksViewMode = "list" | "kanban" | "calendar";

interface TasksPageHeaderProps {
  viewMode?: TasksViewMode;
  onViewModeChange?: (mode: TasksViewMode) => void;
  onAddTask?: () => void;
}

const VIEW_ICONS: { mode: TasksViewMode; Icon: typeof List; label: string }[] = [
  { mode: "list", Icon: List, label: "عرض القائمة" },
  { mode: "kanban", Icon: LayoutGrid, label: "عرض اللوحات" },
  { mode: "calendar", Icon: CalendarDays, label: "عرض التقويم" },
];

export function TasksPageHeader({ viewMode = "list", onViewModeChange, onAddTask }: TasksPageHeaderProps) {
  return (
    <header
      className="border-b border-[#E7ECF3]/80 bg-[#F7F9FC] pb-4 pt-1 w-full min-w-0 max-w-full overflow-hidden"
      dir="rtl"
      aria-label="رأس صفحة المهام"
    >
      <div className="flex flex-col gap-3 w-full min-w-0 overflow-hidden">
        {/* سطر واحد: العنوان + أيقونات العرض */}
        <div className="flex items-center justify-between gap-3 w-full min-w-0 overflow-hidden">
          <h1 className="text-[18px] font-semibold tracking-tight text-[var(--text-primary)] break-words overflow-hidden min-w-0 leading-[1.4]">
            المهام
          </h1>
          <div className="flex items-center gap-1 shrink-0">
            {VIEW_ICONS.map(({ mode, Icon, label }) => (
              <button
                key={mode}
                type="button"
                onClick={() => onViewModeChange?.(mode)}
                aria-label={label}
                aria-pressed={viewMode === mode}
                className={`flex h-9 w-9 min-h-[36px] min-w-[36px] items-center justify-center rounded-full transition-colors touch-manipulation ${
                  viewMode === mode
                    ? "bg-[#0E4A8A] text-white"
                    : "bg-white text-[#6C7A89] shadow-[0_1px_3px_rgba(0,0,0,0.04)] hover:bg-[#F1F5F9] hover:text-[#15314B]"
                }`}
              >
                <Icon className="h-4 w-4" strokeWidth={2} />
              </button>
            ))}
          </div>
        </div>
        <p className="text-[13px] text-[var(--text-secondary)] leading-[1.5] max-w-full break-words overflow-hidden">
          إدارة المهام اليومية، المجدولة، والمشتركة في مكان واحد
        </p>
        <button
          type="button"
          onClick={onAddTask}
          className="mx-auto flex h-11 max-w-[420px] w-full min-w-0 items-center justify-center gap-2 rounded-[12px] bg-[#0E4A8A] text-[15px] font-semibold text-white shadow-sm transition-all duration-200 hover:bg-[#0c3d73] active:scale-[0.98] touch-manipulation"
        >
          <Plus className="h-4 w-4 shrink-0" strokeWidth={2.5} />
          إضافة مهمة
        </button>
      </div>
    </header>
  );
}
