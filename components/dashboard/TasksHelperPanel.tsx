"use client";

import { useState } from "react";
import Link from "next/link";
import { Lightbulb, Target, Zap, Calendar, Clock, AlertCircle, FolderOpen, TrendingUp, ChevronDown, ChevronUp } from "lucide-react";

/** إحصائيات "نظرة اليوم" من البيانات الفعلية */
export interface TodayOutlookStats {
  todayTotal: number;
  completedToday: number;
}

/** عنصر لأقرب المواعيد (من البيانات الفعلية) */
export interface UpcomingItem {
  id: string;
  time: string;
  title: string;
  priority: "high" | "medium" | "low";
}

const PRIORITY_DOT: Record<"high" | "medium" | "low", string> = {
  high: "bg-amber-500",
  medium: "bg-blue-500",
  low: "bg-slate-400",
};

/** عنصر للمهام المتأخرة (من البيانات الفعلية) */
export interface OverdueItem {
  id: string;
  title: string;
  due: string;
}

const OVERDUE_PREVIEW_MAX = 3;

/** عنصر تصنيف (من البيانات الفعلية) */
export interface CategoryItem {
  label: string;
  count: number;
}

/** إحصائيات الإنجاز (مهام مكتملة وإجمالي — لا يوجد completed_at لذا نعرض الإجمالي) */
export interface WeeklyProgressStats {
  completedCount: number;
  totalCount: number;
}

interface TasksHelperPanelProps {
  /** إحصائيات نظرة اليوم من البيانات الفعلية */
  todayOutlook?: TodayOutlookStats | null;
  /** تحميل بيانات نظرة اليوم */
  todayOutlookLoading?: boolean;
  /** أقرب المواعيد من البيانات الفعلية */
  upcomingItems?: UpcomingItem[];
  /** تحميل أقرب المواعيد */
  upcomingLoading?: boolean;
  /** المهام المتأخرة من البيانات الفعلية */
  overdueItems?: OverdueItem[];
  /** تحميل المهام المتأخرة */
  overdueLoading?: boolean;
  /** إحصائيات الإنجاز (مكتمل / إجمالي) من البيانات الفعلية */
  weeklyProgress?: WeeklyProgressStats | null;
  /** تحميل إحصائيات الإنجاز */
  weeklyProgressLoading?: boolean;
  /** اقتراح اليوم (نص مبنٍ على المهام الفعلية) */
  todaySuggestion?: string | null;
  /** تحميل اقتراح اليوم */
  todaySuggestionLoading?: boolean;
  /** التصنيفات مع العدد من البيانات الفعلية */
  categoryItems?: CategoryItem[];
  /** تحميل التصنيفات */
  categoryItemsLoading?: boolean;
}

export function TasksHelperPanel({
  todayOutlook,
  todayOutlookLoading = false,
  upcomingItems = [],
  upcomingLoading = false,
  overdueItems = [],
  overdueLoading = false,
  weeklyProgress,
  weeklyProgressLoading = false,
  todaySuggestion,
  todaySuggestionLoading = false,
  categoryItems = [],
  categoryItemsLoading = false,
}: TasksHelperPanelProps = {}) {
  const [showMore, setShowMore] = useState(false);
  const todayTotal = todayOutlook?.todayTotal ?? 0;
  const completedToday = todayOutlook?.completedToday ?? 0;
  const remaining = todayTotal - completedToday;
  const progressPercent =
    todayTotal > 0 ? Math.round((completedToday / todayTotal) * 100) : 0;

  return (
    <aside
      aria-label="لوحة المساعدة"
      className="w-full min-w-0 max-w-full overflow-hidden lg:w-[280px] xl:w-[300px] lg:shrink-0 order-2 lg:order-2"
      dir="rtl"
    >
      <div className="lg:sticky lg:top-24 space-y-3 w-full min-w-0 max-w-full overflow-hidden p-4">
        <div className="flex items-center gap-1.5 min-w-0">
          <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#E7ECF3] text-[#6C7A89]">
            <Lightbulb className="h-3.5 w-3.5" strokeWidth={2} />
          </div>
          <h2 className="text-[13px] font-medium text-[var(--text-secondary)] truncate min-w-0">لوحة مساعدة</h2>
        </div>

        {/* 1. نظرة اليوم */}
        <div
          className="rounded-lg bg-[#F8FAFC] p-2.5 min-w-0 max-w-full shadow-[0_1px_3px_rgba(0,0,0,0.04)]"
          aria-label="نظرة اليوم"
        >
          <div className="flex items-center gap-1.5 mb-1.5">
            <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-[#0E4A8A]/10 text-[#0E4A8A]">
              <Calendar className="h-3 w-3" strokeWidth={2} />
            </div>
            <span className="text-[13px] font-medium text-[var(--text-secondary)]">نظرة اليوم</span>
          </div>
          {todayOutlookLoading ? (
            <div className="space-y-1.5 animate-pulse">
              <div className="h-3 w-full max-w-[80%] rounded bg-[#E7ECF3]" />
              <div className="h-1.5 w-full rounded-full bg-[#E7ECF3]" />
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-1 text-[12px] text-[var(--text-meta)] mb-1.5">
                <span>مهام اليوم: {todayTotal}</span>
                <span className="text-emerald-600 font-medium">مكتمل: {completedToday}</span>
                <span>متبقي: {remaining}</span>
              </div>
              <div className="h-1.5 w-full min-w-0 rounded-full bg-[#E7ECF3] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#0E4A8A]/70 transition-all duration-500 ease-out"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </>
          )}
        </div>

        {/* 2. أقرب المواعيد */}
        <div
          className="rounded-lg bg-[#F8FAFC] p-2.5 min-w-0 max-w-full shadow-[0_1px_3px_rgba(0,0,0,0.04)]"
          aria-label="أقرب المواعيد"
        >
          <div className="flex items-center gap-1.5 mb-1.5 min-w-0">
            <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-[#0E4A8A]/10 text-[#0E4A8A]">
              <Clock className="h-3 w-3" strokeWidth={2} />
            </div>
            <span className="text-[13px] font-medium text-[var(--text-secondary)] break-words min-w-0">أقرب المواعيد</span>
          </div>
          {upcomingLoading ? (
            <ul className="space-y-1 min-w-0 animate-pulse">
              {[1, 2, 3].map((i) => (
                <li key={i} className="flex items-start gap-1.5 rounded py-1 pr-1.5 min-w-0">
                  <span className="h-3 w-12 rounded bg-[#E7ECF3]" />
                  <span className="h-3 flex-1 max-w-[70%] rounded bg-[#E7ECF3]" />
                </li>
              ))}
            </ul>
          ) : upcomingItems.length === 0 ? (
            <p className="text-[12px] text-[var(--text-meta)] py-1">لا مواعيد قريبة</p>
          ) : (
            <ul className="space-y-1.5 min-w-0">
              {upcomingItems.map((item) => (
                <li
                  key={item.id}
                  className="grid grid-cols-[auto_1fr_auto] gap-2 items-start rounded py-1 pr-1.5 transition-colors hover:bg-white/60 min-w-0"
                >
                  <span className="text-[12px] text-[var(--text-meta)] text-left whitespace-nowrap" title={item.time}>
                    {item.time}
                  </span>
                  <span className="min-w-0 overflow-hidden text-[13px] text-[var(--text-body)] line-clamp-2 break-words" title={item.title}>
                    {item.title}
                  </span>
                  <span
                    className={`h-1 w-1 rounded-full mt-1.5 ${PRIORITY_DOT[item.priority]}`}
                    title={item.priority === "high" ? "عالية" : item.priority === "medium" ? "متوسطة" : "منخفضة"}
                    aria-hidden
                  />
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* 3. المهام المتأخرة */}
        <div
          className="rounded-lg bg-[#F8FAFC] p-2.5 min-w-0 max-w-full shadow-[0_1px_3px_rgba(0,0,0,0.04)]"
          aria-label="المهام المتأخرة"
        >
          <div className="flex items-center justify-between gap-1.5 mb-1.5 min-w-0">
            <div className="flex items-center gap-1.5 min-w-0">
              <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-amber-100 text-amber-600">
                <AlertCircle className="h-3 w-3" strokeWidth={2} />
              </div>
              <span className="text-[13px] font-medium text-[var(--text-secondary)] truncate">المهام المتأخرة</span>
            </div>
            {!overdueLoading && (
              <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[12px] font-medium text-amber-700 shrink-0">
                {overdueItems.length}
              </span>
            )}
          </div>
          {overdueLoading ? (
            <div className="space-y-1 mb-2 min-w-0 animate-pulse">
              {[1, 2].map((i) => (
                <div key={i} className="flex gap-1.5 py-1 pr-1.5 min-w-0">
                  <span className="h-4 flex-1 rounded bg-[#E7ECF3]" />
                  <span className="h-4 w-10 rounded bg-[#E7ECF3] shrink-0" />
                </div>
              ))}
            </div>
          ) : overdueItems.length === 0 ? (
            <p className="text-[12px] text-[var(--text-meta)] py-1 mb-2">لا مهام متأخرة</p>
          ) : (
            <ul className="space-y-1 mb-2 min-w-0">
              {overdueItems.slice(0, OVERDUE_PREVIEW_MAX).map((item) => (
                <li
                  key={item.id}
                  className="flex items-center gap-1.5 rounded py-1 pr-1.5 transition-colors hover:bg-amber-50/50 min-w-0"
                >
                  <span className="flex-1 min-w-0 text-[13px] text-[var(--text-body)] line-clamp-1">
                    {item.title}
                  </span>
                  <span className="shrink-0 text-[12px] text-amber-600">{item.due}</span>
                </li>
              ))}
            </ul>
          )}
          {!overdueLoading && overdueItems.length > 0 && (
            <Link
              href="/dashboard/tasks?tab=overdue"
              className="block w-full rounded-md bg-amber-50/80 py-1.5 shadow-[0_1px_2px_rgba(0,0,0,0.04)] text-center text-[13px] font-medium text-amber-700 transition-colors hover:bg-amber-100/80 min-h-[36px] flex items-center justify-center touch-manipulation"
            >
              عرض الكل
            </Link>
          )}
        </div>

        {/* 4. الإنجاز الأسبوعي */}
        <div
          className="rounded-lg bg-[#F8FAFC] p-2.5 min-w-0 max-w-full shadow-[0_1px_3px_rgba(0,0,0,0.04)]"
          aria-label="الإنجاز الأسبوعي"
        >
          <div className="flex items-center gap-1.5 mb-1.5">
            <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-emerald-100 text-emerald-600">
              <TrendingUp className="h-3 w-3" strokeWidth={2} />
            </div>
            <span className="text-[13px] font-medium text-[var(--text-secondary)]">الإنجاز</span>
          </div>
          {weeklyProgressLoading ? (
            <div className="space-y-2 animate-pulse">
              <div className="h-3 w-24 rounded bg-[#E7ECF3]" />
              <div className="h-1.5 w-full rounded-full bg-[#E7ECF3]" />
            </div>
          ) : (
            <>
              <p className="text-[12px] text-[var(--text-meta)] mb-2">
                {weeklyProgress && weeklyProgress.totalCount > 0
                  ? `${weeklyProgress.completedCount} من ${weeklyProgress.totalCount} مهمة مكتملة`
                  : "لا توجد مهام بعد — أكمل مهامًا لرؤية الإنجاز"}
              </p>
              {weeklyProgress && weeklyProgress.totalCount > 0 && (
                <div className="h-1.5 w-full min-w-0 rounded-full bg-[#E7ECF3] overflow-hidden" role="progressbar" aria-valuenow={weeklyProgress.completedCount} aria-valuemin={0} aria-valuemax={weeklyProgress.totalCount}>
                  <div
                    className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                    style={{
                      width: `${Math.round((weeklyProgress.completedCount / weeklyProgress.totalCount) * 100)}%`,
                    }}
                  />
                </div>
              )}
            </>
          )}
        </div>

        {/* عرض المزيد */}
        <button
          type="button"
          onClick={() => setShowMore((v) => !v)}
          className="flex w-full items-center justify-center gap-1 rounded-lg bg-[#F8FAFC] py-2 shadow-[0_1px_3px_rgba(0,0,0,0.04)] text-[13px] font-medium text-[var(--text-secondary)] transition-colors hover:bg-white hover:text-[#0E4A8A] min-h-[36px] touch-manipulation"
        >
          {showMore ? (
            <>
              <ChevronUp className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
              عرض أقل
            </>
          ) : (
            <>
              <ChevronDown className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
              عرض المزيد
            </>
          )}
        </button>

        {showMore && (
          <div className="space-y-3 pt-0 min-w-0 max-w-full">
            <div className="rounded-lg bg-[#F8FAFC] p-2.5 min-w-0 max-w-full shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
              <div className="flex items-center gap-1.5 mb-1.5">
                <Target className="h-3 w-3 text-[#0E4A8A]/80 shrink-0" strokeWidth={2} />
                <span className="text-[13px] font-medium text-[var(--text-secondary)]">اقتراح اليوم</span>
              </div>
              {todaySuggestionLoading ? (
                <div className="h-10 w-full rounded bg-[#E7ECF3] animate-pulse" aria-hidden />
              ) : (
                <p className="text-[13px] text-[var(--text-secondary)] leading-[1.5]">
                  {todaySuggestion && todaySuggestion.trim() ? todaySuggestion : "أضف مهامًا أو راجع قائمتك لرؤية اقتراح مخصص."}
                </p>
              )}
            </div>

            <div
              className="rounded-lg bg-[#F8FAFC] p-2.5 min-w-0 max-w-full shadow-[0_1px_3px_rgba(0,0,0,0.04)]"
              aria-label="التصنيفات"
            >
              <div className="flex items-center gap-1.5 mb-1.5">
                <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-[#0E4A8A]/10 text-[#0E4A8A]">
                  <FolderOpen className="h-3 w-3" strokeWidth={2} />
                </div>
                <span className="text-[13px] font-medium text-[var(--text-secondary)]">التصنيفات</span>
              </div>
              {categoryItemsLoading ? (
                <ul className="space-y-1.5 min-w-0 animate-pulse">
                  {[1, 2, 3].map((i) => (
                    <li key={i} className="space-y-0.5 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="h-4 w-20 rounded bg-[#E7ECF3]" />
                        <span className="h-4 w-8 rounded bg-[#E7ECF3] shrink-0" />
                      </div>
                      <div className="h-1 w-full rounded-full bg-[#E7ECF3]" />
                    </li>
                  ))}
                </ul>
              ) : categoryItems.length === 0 ? (
                <p className="text-[12px] text-[var(--text-meta)] py-1">لا تصنيفات بعد — أضف مهامًا واختر تصنيفاتها.</p>
              ) : (
                <ul className="space-y-1.5 min-w-0">
                  {categoryItems.map((cat, i) => {
                    const total = categoryItems.reduce((s, c) => s + c.count, 0);
                    const percent = total > 0 ? Math.round((cat.count / total) * 100) : 0;
                    return (
                      <li key={`${cat.label}-${i}`} className="space-y-0.5 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[13px] text-[var(--text-body)] truncate">{cat.label}</span>
                          <span className="text-[12px] text-[var(--text-meta)] shrink-0">{percent}%</span>
                        </div>
                        <div className="h-1 w-full rounded-full bg-[#E7ECF3] overflow-hidden min-w-0">
                          <div
                            className="h-full rounded-full bg-[#0E4A8A]/50 transition-all duration-500"
                            style={{ width: `${percent}%` }}
                          />
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            <div className="rounded-lg bg-[#F8FAFC] p-2.5 min-w-0 max-w-full shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
              <div className="flex items-center gap-1.5 mb-1.5">
                <Zap className="h-3 w-3 text-amber-500/80 shrink-0" strokeWidth={2} />
                <span className="text-[13px] font-medium text-[var(--text-secondary)]">نصائح سريعة</span>
              </div>
              <ul className="space-y-1 text-[13px] text-[var(--text-secondary)] leading-[1.5]">
                <li>• اسحب المهمة لليمين لإكمالها بسرعة</li>
                <li>• استخدم التصفية لعرض المهام المتأخرة فقط</li>
                <li>• رتب حسب الأولوية لتركيز أفضل</li>
              </ul>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
