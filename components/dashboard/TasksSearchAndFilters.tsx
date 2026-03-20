"use client";

import { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import { Search, ChevronDown, RotateCcw } from "lucide-react";

const PRIORITY_OPTIONS = [
  { value: "", label: "كل الأولويات" },
  { value: "high", label: "مرتفعة" },
  { value: "medium", label: "متوسطة" },
  { value: "low", label: "منخفضة" },
];

const STATUS_OPTIONS = [
  { value: "", label: "كل الحالات" },
  { value: "todo", label: "لم تبدأ" },
  { value: "in_progress", label: "قيد التنفيذ" },
  { value: "done", label: "مكتملة" },
];

const TYPE_OPTIONS = [
  { value: "", label: "كل الأنواع" },
  { value: "task", label: "مهمة" },
  { value: "meeting", label: "اجتماع" },
  { value: "reminder", label: "تذكير" },
];

const DATE_OPTIONS = [
  { value: "", label: "كل التواريخ" },
  { value: "today", label: "اليوم" },
  { value: "week", label: "هذا الأسبوع" },
  { value: "month", label: "هذا الشهر" },
];

type FilterKey = "priority" | "status" | "type" | "date";

const MAIN_FILTERS: { key: FilterKey; label: string; options: { value: string; label: string }[] }[] = [
  { key: "priority", label: "الأولوية", options: PRIORITY_OPTIONS },
  { key: "type", label: "النوع", options: TYPE_OPTIONS },
  { key: "date", label: "التاريخ", options: DATE_OPTIONS },
  { key: "status", label: "الحالة", options: STATUS_OPTIONS },
];

/* ترتيب العرض: سطران — [الأولوية][النوع] ثم [التاريخ][الحالة] */
const FILTERS_ROW_1: FilterKey[] = ["priority", "type"];
const FILTERS_ROW_2: FilterKey[] = ["date", "status"];

export interface TasksFiltersState {
  search: string;
  priority: string;
  status: string;
  type: string;
  date: string;
}

const defaultFilters: TasksFiltersState = {
  search: "",
  priority: "",
  status: "",
  type: "",
  date: "",
};

interface TasksSearchAndFiltersProps {
  value?: Partial<TasksFiltersState>;
  onChange?: (filters: TasksFiltersState) => void;
  className?: string;
}

export function TasksSearchAndFilters({
  value,
  onChange,
  className = "",
}: TasksSearchAndFiltersProps) {
  const [search, setSearch] = useState(value?.search ?? defaultFilters.search);
  const [filters, setFilters] = useState({
    priority: value?.priority ?? defaultFilters.priority,
    status: value?.status ?? defaultFilters.status,
    type: value?.type ?? defaultFilters.type,
    date: value?.date ?? defaultFilters.date,
  });
  const [openDropdown, setOpenDropdown] = useState<FilterKey | null>(null);
  const [dropdownPosition, setDropdownPosition] = useState<{ top: number; right: number } | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const portalDropdownRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const next: TasksFiltersState = { search, ...filters };
    onChange?.(next);
  }, [search, filters, onChange]);

  const handleFilterButtonClick = (key: FilterKey, e: React.MouseEvent<HTMLButtonElement>) => {
    if (openDropdown === key) {
      setOpenDropdown(null);
      setDropdownPosition(null);
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    setDropdownPosition({
      top: rect.bottom + 4,
      right: typeof window !== "undefined" ? window.innerWidth - rect.right : 0,
    });
    setOpenDropdown(key);
  };

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      const target = e.target as Node;
      const inContainer = containerRef.current?.contains(target);
      const inPortal = portalDropdownRef.current?.contains(target);
      if (!inContainer && !inPortal) {
        setOpenDropdown(null);
        setDropdownPosition(null);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const setFilter = (key: FilterKey, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setOpenDropdown(null);
    setDropdownPosition(null);
  };

  const resetFilters = () => {
    setSearch(defaultFilters.search);
    setFilters({
      priority: defaultFilters.priority,
      status: defaultFilters.status,
      type: defaultFilters.type,
      date: defaultFilters.date,
    });
    setOpenDropdown(null);
    setDropdownPosition(null);
  };

  const hasActiveFilters =
    search.trim() !== "" ||
    filters.priority !== "" ||
    filters.status !== "" ||
    filters.type !== "" ||
    filters.date !== "";

  const getFilterLabel = (key: FilterKey) => {
    const config = MAIN_FILTERS.find((f) => f.key === key);
    if (!config) return "";
    const option = config.options.find((o) => o.value === (filters as Record<string, string>)[key]);
    return option?.label ?? config.label;
  };

  return (
    <div className={`space-y-3 w-full min-w-0 max-w-full overflow-hidden ${className}`.trim()} dir="rtl" ref={containerRef}>
      {/* سطر أول: بحث بعرض كامل */}
      <div className="relative w-full min-w-0 max-w-full overflow-hidden">
        <Search
          className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8] pointer-events-none"
          strokeWidth={2}
          aria-hidden
        />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="ابحث بعنوان المهمة أو الوصف..."
          aria-label="بحث في المهام"
          className="h-10 w-full min-w-0 max-w-full rounded-[10px] bg-[#F7F9FC] pr-10 pl-4 text-[14px] font-normal text-[var(--text-primary)] placeholder:text-[var(--text-meta)] shadow-[0_1px_3px_rgba(0,0,0,0.04)] transition-all focus:outline-none focus:ring-2 focus:ring-[#0E4A8A]/20 focus:shadow-[0_1px_3px_rgba(14,74,138,0.08)] touch-manipulation box-border"
        />
      </div>

      {/* سطران للفلاتر: [الأولوية][النوع] ثم [التاريخ][الحالة] */}
      <div className="space-y-2 w-full min-w-0 max-w-full overflow-hidden">
        <div className="grid grid-cols-2 gap-2 w-full min-w-0 max-w-full tasks-grid-cols-2">
          {[FILTERS_ROW_1, FILTERS_ROW_2].flat().map((key) => {
            const config = MAIN_FILTERS.find((f) => f.key === key);
            if (!config) return null;
            const { options } = config;
            const isOpen = openDropdown === key;
            const currentLabel = getFilterLabel(key);
            return (
              <div key={key} className="relative min-w-0">
                <button
                  type="button"
                  onClick={(e) => handleFilterButtonClick(key, e)}
                  className={`
                    flex h-10 w-full min-w-0 items-center justify-between gap-1.5 rounded-[10px] px-3 text-[14px] font-normal touch-manipulation shadow-[0_1px_3px_rgba(0,0,0,0.04)]
                    transition-all
                    ${isOpen || (filters as Record<string, string>)[key]
                      ? "bg-[#EAF7FD] text-[#0E4A8A] shadow-[0_1px_3px_rgba(14,74,138,0.08)]"
                      : "bg-[#F7F9FC] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:shadow-[0_1px_3px_rgba(0,0,0,0.06)]"
                    }
                  `}
                >
                  <span className="truncate min-w-0">{currentLabel}</span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 shrink-0 transition-transform ${isOpen ? "rotate-180" : ""}`}
                    strokeWidth={2}
                  />
                </button>
                {isOpen && config && dropdownPosition && typeof document !== "undefined" && createPortal(
                  <div
                    ref={portalDropdownRef}
                    role="listbox"
                    className="fixed z-[9999] min-w-[120px] max-w-[min(200px,90vw)] rounded-xl bg-white py-1 shadow-[0_6px_20px_rgba(0,0,0,0.08)] max-h-[280px] overflow-y-auto overflow-x-hidden"
                    style={{ top: dropdownPosition.top, right: dropdownPosition.right, left: "auto" }}
                    dir="rtl"
                  >
                    {config.options.map((opt) => (
                      <button
                        key={opt.value || "all"}
                        type="button"
                        role="option"
                        onClick={() => setFilter(key, opt.value)}
                        className={`w-full px-3 py-2.5 text-right text-[14px] font-normal transition-colors hover:bg-[#F1F5F9] min-h-[44px] ${
                          (filters as Record<string, string>)[key] === opt.value
                            ? "font-medium text-[#0E4A8A] bg-[#EAF7FD]/50"
                            : "text-[var(--text-primary)]"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>,
                  document.body
                )}
              </div>
            );
          })}
        </div>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={resetFilters}
            aria-label="إعادة تعيين الفلاتر"
            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-2 text-[14px] font-medium text-[var(--text-secondary)] transition-colors hover:bg-[#F1F5F9] hover:text-[var(--text-primary)] min-h-[40px] touch-manipulation"
          >
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={2} />
            إعادة تعيين
          </button>
        )}
      </div>
    </div>
  );
}
