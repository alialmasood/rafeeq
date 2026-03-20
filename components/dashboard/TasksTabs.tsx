"use client";

import React, { useState } from "react";

export type TasksTabId =
  | "all"
  | "today"
  | "upcoming"
  | "overdue"
  | "completed"
  | "postponed"
  | "archived"
  | "shared";

/** التبويبات الظاهرة في الشريط — المكتملة والمؤرشفة تُفتحان من قائمة الصورة الشخصية */
const TABS: { id: TasksTabId; label: string }[] = [
  { id: "all", label: "الكل" },
  { id: "today", label: "اليوم" },
  { id: "upcoming", label: "القادمة" },
  { id: "overdue", label: "المتأخرة" },
  { id: "postponed", label: "المؤجلة" },
];

/** ألوان هادئة من لوحة التطبيق لتمييز كل تبويب (حد أو لون خفيف) */
const TAB_ACCENT: Record<string, { border: string; bg: string; text: string }> = {
  all: { border: "border-s-[#0E4A8A]", bg: "bg-[#0E4A8A]/08", text: "text-[#0E4A8A]" },
  today: { border: "border-s-[#43C0D9]", bg: "bg-[#43C0D9]/10", text: "text-[#1E5C8D]" },
  upcoming: { border: "border-s-[#6C7A89]", bg: "bg-[#6C7A89]/08", text: "text-[#45556c]" },
  overdue: { border: "border-s-[#F59A23]", bg: "bg-[#F59A23]/10", text: "text-[#b75000]" },
  postponed: { border: "border-s-[#64748B]", bg: "bg-[#64748B]/08", text: "text-[#475569]" },
};

interface TasksTabsProps {
  active?: TasksTabId;
  onChange?: (id: TasksTabId) => void;
  className?: string;
}

export function TasksTabs({ active: controlledActive, onChange, className = "" }: TasksTabsProps) {
  const [internalActive, setInternalActive] = useState<TasksTabId>("all");
  const active = controlledActive ?? internalActive;

  const setActive = (id: TasksTabId) => {
    if (onChange) onChange(id);
    else setInternalActive(id);
  };

  return (
    <div
      role="tablist"
      aria-label="تصفية المهام"
      className={`flex flex-nowrap w-full min-w-0 max-w-full gap-0 overflow-x-auto overflow-y-hidden rounded-xl bg-[#EAF7FD]/70 p-1 shadow-[0_1px_3px_rgba(0,0,0,0.04)] scrollbar-thin ${className}`.trim()}
      dir="rtl"
    >
      {TABS.map((tab, index) => {
        const isActive = active === tab.id;
        const accent = TAB_ACCENT[tab.id] ?? TAB_ACCENT.all;
        return (
          <React.Fragment key={tab.id}>
            {index > 0 && (
              <div
                className="w-px self-center h-4 shrink-0 bg-[#E7ECF3] rounded-full"
                aria-hidden
              />
            )}
            <button
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-controls="tasks-list"
              id={`tab-${tab.id}`}
              onClick={() => setActive(tab.id)}
              className={`
                flex-1 min-w-0 flex items-center justify-center rounded-lg px-[12px] py-1.5 text-[13px] font-medium leading-[1.4] touch-manipulation
                transition-colors duration-200 border-s-2 ${accent.border}
                ${isActive
                  ? `bg-white shadow-[0_1px_3px_rgba(0,0,0,0.06)] ${accent.text}`
                  : "bg-transparent text-[var(--text-secondary)] hover:bg-white/60"
                }
              `}
            >
              {tab.label}
            </button>
          </React.Fragment>
        );
      })}
    </div>
  );
}
