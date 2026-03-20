"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, Plus, Calendar, AlertTriangle, ListTodo, Clock } from "lucide-react";
import { getCurrentUserId } from "@/lib/auth-client";

type TaskLite = {
  id?: string;
  title?: string;
  description?: string | null;
  dueDate?: string | null;
  dueTime?: string | null;
  postponedUntil?: string | null;
  priority?: "high" | "medium" | "low";
  status?: string;
  category?: string | null;
};

function getEffectiveDate(t: TaskLite): string | undefined {
  const d = t.status === "postponed" && t.postponedUntil
    ? t.postponedUntil
    : t.dueDate;
  return d?.slice(0, 10);
}

type ViewMode = "today" | "week" | "month";
type FilterMode = "all" | "task" | "appointment" | "meeting";

const WEEKDAYS = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
const MONTHS = [
  "يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو",
  "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر",
];

function dateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function formatTimeAr(time?: string | null): string {
  if (!time) return "—";
  const [hStr, mStr] = String(time).slice(0, 5).split(":").concat(["0"]);
  const h = Number(hStr) || 0;
  const m = Number(mStr) || 0;
  if (h < 12) return `${h}:${String(m).padStart(2, "0")} ص`;
  if (h === 12) return `12:${String(m).padStart(2, "0")} م`;
  return `${h - 12}:${String(m).padStart(2, "0")} م`;
}

function formatDateAr(key: string): string {
  const [y, m, d] = key.split("-").map(Number);
  if (!y || !m || !d) return key;
  const date = new Date(y, m - 1, d);
  return `${WEEKDAYS[date.getDay()]} ${d} ${MONTHS[m - 1]} ${y}`;
}

function getTypeLabel(cat?: string | null): string {
  if (!cat) return "مهمة";
  const c = cat.toLowerCase();
  if (c.includes("meeting") || c.includes("اجتماع")) return "اجتماع";
  if (c.includes("appointment") || c.includes("موعد")) return "موعد";
  if (c.includes("follow") || c.includes("متابعة")) return "متابعة";
  return "مهمة";
}

function getStatusLabel(task: TaskLite): string {
  const status = task.status || "active";
  const effDate = getEffectiveDate(task);
  const key = effDate ? dateKey(new Date(effDate)) : "";
  const today = dateKey(new Date());
  if (status === "completed") return "مكتملة";
  if (status === "postponed") return "مؤجلة";
  if (status === "archived") return "مؤرشفة";
  if (key && key < today) return "متأخرة";
  if (key === today) return "اليوم";
  return "قادمة";
}

function getPriorityLabel(p?: string): string {
  if (p === "high") return "عالية";
  if (p === "low") return "منخفضة";
  return "متوسطة";
}

function parseTimeForSort(time?: string | null): number {
  if (!time) return 9999;
  const [h, m] = String(time).slice(0, 5).split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

const DEFAULT_DURATION_MIN = 30;

function tasksOverlap(a: TaskLite, b: TaskLite): boolean {
  const keyA = getEffectiveDate(a);
  const keyB = getEffectiveDate(b);
  if (!keyA || !keyB || keyA !== keyB) return false;
  if (!a.dueTime || !b.dueTime) return false;
  const startA = parseTimeForSort(a.dueTime);
  const startB = parseTimeForSort(b.dueTime);
  const endA = startA + DEFAULT_DURATION_MIN;
  const endB = startB + DEFAULT_DURATION_MIN;
  return startA < endB && startB < endA;
}

function findOverlapGroups(tasks: TaskLite[]): TaskLite[][] {
  const n = tasks.length;
  const id = (t: TaskLite) => t.id || "";
  const parent: Record<string, string> = {};
  tasks.forEach((t) => { parent[id(t)] = id(t); });
  const find = (x: string): string => { parent[x] = parent[x] === x ? x : find(parent[x]); return parent[x]; };
  const union = (a: string, b: string) => { parent[find(a)] = find(b); };
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      if (tasksOverlap(tasks[i], tasks[j])) union(id(tasks[i]), id(tasks[j]));
    }
  }
  const map = new Map<string, TaskLite[]>();
  for (const t of tasks) {
    const root = find(id(t));
    if (!map.has(root)) map.set(root, []);
    map.get(root)!.push(t);
  }
  return Array.from(map.values()).filter((g) => g.length >= 2);
}

export function AgendaPageContent() {
  const router = useRouter();
  const [tasks, setTasks] = useState<TaskLite[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<ViewMode>("week");
  const [filterMode, setFilterMode] = useState<FilterMode>("all");
  const [search, setSearch] = useState("");
  const userId = getCurrentUserId();

  useEffect(() => {
    if (!userId) {
      setTasks([]);
      setLoading(false);
      return;
    }
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const res = await fetch("/api/tasks", { headers: { "X-User-Id": userId } });
        const data = await res.json();
        if (!cancelled && data?.ok && Array.isArray(data.tasks)) {
          setTasks(data.tasks.filter((t: TaskLite) => t.status !== "archived"));
        }
      } catch {
        if (!cancelled) setTasks([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [userId]);

  const filteredTasks = useMemo(() => {
    let list = tasks.filter((t) => {
      if (filterMode === "all") return true;
      const type = getTypeLabel(t.category);
      if (filterMode === "task" && type === "مهمة") return true;
      if (filterMode === "appointment" && type === "موعد") return true;
      if (filterMode === "meeting" && type === "اجتماع") return true;
      return false;
    });
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter((t) =>
        (t.title || "").toLowerCase().includes(q) ||
        (t.description || "").toLowerCase().includes(q)
      );
    }
    return list;
  }, [tasks, filterMode, search]);

  const todayKey = dateKey(new Date());

  const overlapGroups = useMemo(() => findOverlapGroups(filteredTasks), [filteredTasks]);
  const hasOverlaps = overlapGroups.length > 0;

  const { nearbyTasks, totalTasksCount } = useMemo(() => {
    const now = new Date();
    const tomorrow = new Date(now);
    tomorrow.setDate(now.getDate() + 1);
    const todayK = dateKey(now);
    const tomorrowK = dateKey(tomorrow);
    const nearby = filteredTasks
      .filter((t) => {
        const d = getEffectiveDate(t);
        if (!d) return false;
        return (d === todayK || d === tomorrowK) && t.status !== "completed";
      })
      .sort((a, b) => {
        const keyA = getEffectiveDate(a) || "";
        const keyB = getEffectiveDate(b) || "";
        if (keyA !== keyB) return keyA.localeCompare(keyB);
        return parseTimeForSort(a.dueTime) - parseTimeForSort(b.dueTime);
      })
      .slice(0, 5);
    return {
      nearbyTasks: nearby,
      totalTasksCount: filteredTasks.length,
    };
  }, [filteredTasks]);

  const { todayRows, noTimeRows, weekGroups, monthGroups, summary } = useMemo(() => {
    const today: TaskLite[] = [];
    const noTime: TaskLite[] = [];
    const weekMap = new Map<string, TaskLite[]>();
    const monthMap = new Map<string, TaskLite[]>();

    const now = new Date();
    const weekStart = new Date(now);
    weekStart.setDate(now.getDate() - now.getDay());
    weekStart.setHours(0, 0, 0, 0);
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekStart.getDate() + 6);
    weekEnd.setHours(23, 59, 59, 999);

    for (const t of filteredTasks) {
      const d = getEffectiveDate(t);
      if (!d) continue;
      const key = d;

      if (key === todayKey) {
        if (t.dueTime) today.push(t);
        else noTime.push(t);
      }

      const taskDate = new Date(d);
      if (taskDate >= weekStart && taskDate <= weekEnd) {
        if (!weekMap.has(key)) weekMap.set(key, []);
        weekMap.get(key)!.push(t);
      }

      const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
      const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);
      if (taskDate >= monthStart && taskDate <= monthEnd) {
        if (!monthMap.has(key)) monthMap.set(key, []);
        monthMap.get(key)!.push(t);
      }
    }

    today.sort((a, b) => parseTimeForSort(a.dueTime) - parseTimeForSort(b.dueTime));
    noTime.sort((a, b) => (a.title || "").localeCompare(b.title || ""));

    const weekKeys = Array.from(weekMap.keys()).sort();
    const weekGroups: { key: string; tasks: TaskLite[] }[] = weekKeys.map((key) => ({
      key,
      tasks: (weekMap.get(key) || []).sort((a, b) => {
        const ta = parseTimeForSort(a.dueTime);
        const tb = parseTimeForSort(b.dueTime);
        if (ta !== tb) return ta - tb;
        return (a.title || "").localeCompare(b.title || "");
      }),
    }));

    const monthKeys = Array.from(monthMap.keys()).sort();
    const monthGroups: { key: string; tasks: TaskLite[] }[] = monthKeys.map((key) => ({
      key,
      tasks: (monthMap.get(key) || []).sort((a, b) => {
        const ta = parseTimeForSort(a.dueTime);
        const tb = parseTimeForSort(b.dueTime);
        if (ta !== tb) return ta - tb;
        return (a.title || "").localeCompare(b.title || "");
      }),
    }));

    const allToday = [...today, ...noTime];
    const highCount = allToday.filter((t) => t.priority === "high").length;
    const lateCount = allToday.filter((t) => getStatusLabel(t) === "متأخرة").length;

    return {
      todayRows: today,
      noTimeRows: noTime,
      weekGroups,
      monthGroups,
      summary: {
        total: allToday.length,
        high: highCount,
        late: lateCount,
      },
    };
  }, [filteredTasks, todayKey]);

  const showSummary = viewMode === "today" && (todayRows.length > 0 || noTimeRows.length > 0);

  return (
    <div className="w-full max-w-4xl mx-auto" dir="rtl">
      {/* هيدر الصفحة */}
      <header className="mb-6">
        <h1 className="text-[24px] sm:text-[26px] font-bold text-[#0F172A] tracking-tight">
          جدول أعمالي
        </h1>
        <p className="mt-1.5 text-[14px] text-[#64748B]">
          تنظيم واضح لأعمالك اليومية والأسبوعية والشهرية
        </p>
      </header>

      {/* بطاقات الإحصائيات */}
      <div className="mb-5 grid grid-cols-2 gap-3 sm:gap-4">
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0E4A8A]/10 text-[#0E4A8A]">
              <ListTodo className="h-4 w-4" strokeWidth={2} />
            </div>
            <span className="text-[12px] font-medium text-[#64748B]">إجمالي المهام</span>
          </div>
          <p className="mt-2 text-[22px] sm:text-[24px] font-bold text-[#0F172A] tabular-nums">
            {totalTasksCount}
          </p>
          <p className="mt-0.5 text-[11px] text-[#94A3B8]">جميع المهام النشطة والمؤجلة</p>
        </div>
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0E4A8A]/10 text-[#0E4A8A]">
              <Clock className="h-4 w-4" strokeWidth={2} />
            </div>
            <span className="text-[12px] font-medium text-[#64748B]">المهام القريبة</span>
          </div>
          {nearbyTasks.length > 0 ? (
            <>
              <p className="mt-2 text-[14px] font-semibold text-[#0F172A]">
                {nearbyTasks.length} مهمة قادمة
              </p>
              <ul className="mt-2 space-y-1 max-h-[72px] overflow-y-auto">
                {nearbyTasks.slice(0, 4).map((t) => (
                  <li key={t.id}>
                    <Link
                      href={`/dashboard/tasks?task=${t.id}`}
                      className="text-[12px] text-[#475569] hover:text-[#0E4A8A] truncate block"
                    >
                      {formatTimeAr(t.dueTime)} — {t.title || "بدون عنوان"}
                    </Link>
                  </li>
                ))}
                {nearbyTasks.length > 4 && (
                  <li className="text-[11px] text-[#94A3B8]">+{nearbyTasks.length - 4} أخرى</li>
                )}
              </ul>
            </>
          ) : (
            <p className="mt-2 text-[14px] text-[#94A3B8]">لا توجد مهام اليوم أو غدًا</p>
          )}
        </div>
      </div>

      {/* تنبيه التداخل في الوقت */}
      {hasOverlaps && (
        <div className="mb-5 flex items-start gap-3 rounded-2xl border border-amber-300/60 bg-amber-50/80 px-4 py-3">
          <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" strokeWidth={2} />
          <div>
            <p className="text-[14px] font-semibold text-amber-900">
              تنبيه: توجد مهام متداخلة في الوقت
            </p>
            <p className="mt-1 text-[13px] text-amber-800/90">
              {overlapGroups.length === 1 && overlapGroups[0].length === 2
                ? "مهمتان لهما نفس الوقت أو وقت متقاطع."
                : `يوجد ${overlapGroups.length} مجموعات من المهام المتداخلة — راجع الجدول أدناه.`}
            </p>
            <ul className="mt-2 space-y-1">
              {overlapGroups.slice(0, 3).map((group, i) => (
                <li key={i} className="text-[12px] text-amber-800">
                  · {group.map((t) => t.title || "بدون عنوان").join("، ")}
                </li>
              ))}
              {overlapGroups.length > 3 && (
                <li className="text-[12px] text-amber-700">
                  و{overlapGroups.length - 3} مجموعة أخرى
                </li>
              )}
            </ul>
          </div>
        </div>
      )}

      {/* شريط الأدوات */}
      <div className="mb-5 space-y-4">
        <div className="flex flex-wrap gap-2">
          {(["today", "week", "month"] as const).map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => setViewMode(v)}
              className={`px-4 py-2 rounded-xl text-[13px] font-medium transition-all ${
                viewMode === v
                  ? "bg-[#0E4A8A] text-white shadow-sm"
                  : "bg-white text-[#64748B] border border-[#E2E8F0] hover:bg-[#F8FAFC]"
              }`}
            >
              {v === "today" ? "اليوم" : v === "week" ? "هذا الأسبوع" : "هذا الشهر"}
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#94A3B8]" />
            <input
              type="search"
              placeholder="بحث في المهام..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full h-10 pl-4 pr-10 rounded-xl border border-[#E2E8F0] bg-white text-[14px] text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#0E4A8A]/20 focus:border-[#0E4A8A]/40"
            />
          </div>
          <select
            value={filterMode}
            onChange={(e) => setFilterMode(e.target.value as FilterMode)}
            className="h-10 px-4 rounded-xl border border-[#E2E8F0] bg-white text-[14px] text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0E4A8A]/20 min-w-[140px]"
          >
            <option value="all">الكل</option>
            <option value="task">مهام</option>
            <option value="appointment">مواعيد</option>
            <option value="meeting">اجتماعات</option>
          </select>
        </div>
      </div>

      {/* ملخص سريع */}
      {showSummary && (
        <div className="mb-5 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3">
          <p className="text-[13px] text-[#475569]">
            لديك <span className="font-semibold text-[#0F172A]">{summary.total}</span> أعمال اليوم
            {summary.high > 0 && (
              <span className="mr-2">
                · <span className="font-medium text-amber-700">{summary.high}</span> عالية الأولوية
              </span>
            )}
            {summary.late > 0 && (
              <span className="font-medium text-red-600">
                · {summary.late} متأخرة
              </span>
            )}
          </p>
        </div>
      )}

      {/* المحتوى الرئيسي */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 gap-3">
          <div className="h-10 w-10 animate-spin rounded-full border-2 border-[#E2E8F0] border-t-[#0E4A8A]" />
          <span className="text-[14px] text-[#64748B]">جاري تحميل الجدول...</span>
        </div>
      ) : (
        <>
          {viewMode === "today" && (
            <TodayView
              router={router}
              todayRows={todayRows}
              noTimeRows={noTimeRows}
              formatTimeAr={formatTimeAr}
              formatDateAr={formatDateAr}
              getTypeLabel={getTypeLabel}
              getStatusLabel={getStatusLabel}
              getPriorityLabel={getPriorityLabel}
              todayKey={todayKey}
            />
          )}
          {viewMode === "week" && (
            <WeekView
              groups={weekGroups}
              formatTimeAr={formatTimeAr}
              formatDateAr={formatDateAr}
              getTypeLabel={getTypeLabel}
              getStatusLabel={getStatusLabel}
              getPriorityLabel={getPriorityLabel}
              todayKey={todayKey}
            />
          )}
          {viewMode === "month" && (
            <MonthView
              groups={monthGroups}
              formatTimeAr={formatTimeAr}
              formatDateAr={formatDateAr}
              getTypeLabel={getTypeLabel}
              getStatusLabel={getStatusLabel}
              getPriorityLabel={getPriorityLabel}
              todayKey={todayKey}
            />
          )}
        </>
      )}
    </div>
  );
}

function Badge({ children, variant }: { children: string; variant: "type" | "status" | "priority" }) {
  const styles: Record<string, string> = {
    type: "bg-[#E0F2FE] text-[#0369A1]",
    status: "bg-[#F0FDF4] text-[#15803D]",
    statusLate: "bg-red-50 text-red-700",
    statusToday: "bg-[#EFF6FF] text-[#1D4ED8]",
    statusUpcoming: "bg-amber-50 text-amber-700",
    priorityHigh: "bg-red-50 text-red-700",
    priorityMedium: "bg-[#F8FAFC] text-[#475569]",
    priorityLow: "bg-[#F1F5F9] text-[#64748B]",
  };
  let cn = "inline-flex px-2 py-0.5 rounded-md text-[11px] font-medium";
  if (variant === "type") cn += " " + styles.type;
  if (variant === "status") {
    if (children === "متأخرة") cn += " " + styles.statusLate;
    else if (children === "اليوم") cn += " " + styles.statusToday;
    else if (children === "قادمة") cn += " " + styles.statusUpcoming;
    else cn += " " + styles.status;
  }
  if (variant === "priority") {
    if (children === "عالية") cn += " " + styles.priorityHigh;
    else if (children === "منخفضة") cn += " " + styles.priorityLow;
    else cn += " " + styles.priorityMedium;
  }
  return <span className={cn}>{children}</span>;
}

function AgendaRow({
  task,
  formatTimeAr,
  formatDateAr,
  getTypeLabel,
  getStatusLabel,
  getPriorityLabel,
  todayKey,
  compact,
}: {
  task: TaskLite;
  formatTimeAr: (t?: string | null) => string;
  formatDateAr: (k: string) => string;
  getTypeLabel: (c?: string | null) => string;
  getStatusLabel: (t: TaskLite) => string;
  getPriorityLabel: (p?: string) => string;
  todayKey: string;
  compact?: boolean;
}) {
  const key = task.dueDate?.slice(0, 10) || "";
  const time = formatTimeAr(task.dueTime);
  const type = getTypeLabel(task.category);
  const status = getStatusLabel(task);
  const priority = getPriorityLabel(task.priority);

  if (compact) {
    return (
      <Link
        href={`/dashboard/tasks?task=${task.id}`}
        className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 py-3 px-4 rounded-xl hover:bg-[#F8FAFC] transition-colors border-b border-[#F1F5F9] last:border-0"
      >
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-[#0F172A] truncate">{task.title || "بدون عنوان"}</p>
          {task.description && (
            <p className="text-[12px] text-[#64748B] truncate mt-0.5">{task.description}</p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <span className="text-[12px] text-[#64748B] font-medium tabular-nums">{time}</span>
          <Badge variant="type">{type}</Badge>
          <Badge variant="status">{status}</Badge>
          <Badge variant="priority">{priority}</Badge>
        </div>
      </Link>
    );
  }

  return (
    <Link
      href={`/dashboard/tasks?task=${task.id}`}
      className="grid grid-cols-[80px_1fr_70px_90px_80px_70px] gap-4 py-3 px-4 rounded-xl hover:bg-[#F8FAFC] transition-colors border-b border-[#F1F5F9] last:border-0 items-center max-sm:flex max-sm:flex-col max-sm:items-start max-sm:gap-2"
    >
      <span className="text-[13px] font-medium text-[#475569] tabular-nums">{time}</span>
      <div className="min-w-0">
        <p className="font-semibold text-[#0F172A] truncate">{task.title || "بدون عنوان"}</p>
        {task.description && (
          <p className="text-[11px] text-[#94A3B8] truncate mt-0.5">{task.description}</p>
        )}
      </div>
      <Badge variant="type">{type}</Badge>
      <span className="text-[12px] text-[#64748B]">{key ? formatDateAr(key) : "—"}</span>
      <Badge variant="status">{status}</Badge>
      <Badge variant="priority">{priority}</Badge>
    </Link>
  );
}

function TodayView({
  router,
  todayRows,
  noTimeRows,
  formatTimeAr,
  formatDateAr,
  getTypeLabel,
  getStatusLabel,
  getPriorityLabel,
  todayKey,
}: {
  router: ReturnType<typeof useRouter>;
  todayRows: TaskLite[];
  noTimeRows: TaskLite[];
  formatTimeAr: (t?: string | null) => string;
  formatDateAr: (k: string) => string;
  getTypeLabel: (c?: string | null) => string;
  getStatusLabel: (t: TaskLite) => string;
  getPriorityLabel: (p?: string) => string;
  todayKey: string;
}) {
  const hasAny = todayRows.length > 0 || noTimeRows.length > 0;

  if (!hasAny) {
    return (
      <EmptyState
        icon={<Calendar className="h-12 w-12 text-[#94A3B8]" />}
        title="لا توجد أعمال مجدولة اليوم"
        subtitle="أضف مهمة جديدة لبدء تنظيم يومك"
      />
    );
  }

  return (
    <section className="rounded-2xl border border-[#E2E8F0] bg-white overflow-hidden shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
      {/* عرض الجوال: بطاقات رأسية */}
      <div className="sm:hidden divide-y divide-[#F1F5F9]">
        {todayRows.map((task) => (
          <Link
            key={task.id}
            href={`/dashboard/tasks?task=${task.id}`}
            className="flex flex-col gap-2 py-4 px-4 hover:bg-[#F8FAFC] transition-colors"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[13px] font-semibold text-[#475569] tabular-nums">
                {formatTimeAr(task.dueTime)}
              </span>
              <div className="flex gap-1.5 flex-wrap">
                <Badge variant="type">{getTypeLabel(task.category)}</Badge>
                <Badge variant="status">{getStatusLabel(task)}</Badge>
                <Badge variant="priority">{getPriorityLabel(task.priority)}</Badge>
              </div>
            </div>
            <p className="font-semibold text-[#0F172A]">{task.title || "بدون عنوان"}</p>
            {task.description && (
              <p className="text-[12px] text-[#94A3B8] line-clamp-2">{task.description}</p>
            )}
          </Link>
        ))}
      </div>

      {/* عرض الديسكتوب: جدول */}
      <div className="hidden sm:block overflow-x-auto">
        <table className="w-full min-w-[600px]">
          <thead>
            <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC]">
              <th className="text-right py-3 px-4 text-[12px] font-semibold text-[#64748B]">الوقت</th>
              <th className="text-right py-3 px-4 text-[12px] font-semibold text-[#64748B]">المهمة / العنوان</th>
              <th className="text-right py-3 px-4 text-[12px] font-semibold text-[#64748B]">النوع</th>
              <th className="text-right py-3 px-4 text-[12px] font-semibold text-[#64748B]">التاريخ</th>
              <th className="text-right py-3 px-4 text-[12px] font-semibold text-[#64748B]">الحالة</th>
              <th className="text-right py-3 px-4 text-[12px] font-semibold text-[#64748B]">الأولوية</th>
            </tr>
          </thead>
          <tbody>
            {todayRows.map((task) => (
              <tr
                key={task.id}
                onClick={() => router.push(`/dashboard/tasks?task=${task.id}`)}
                className="group hover:bg-[#F8FAFC] transition-colors cursor-pointer"
              >
                <td className="py-3 px-4 text-[13px] font-medium text-[#475569] tabular-nums">
                  {formatTimeAr(task.dueTime)}
                </td>
                <td className="py-3 px-4">
                  <p className="font-semibold text-[#0F172A]">{task.title || "بدون عنوان"}</p>
                  {task.description && (
                    <p className="text-[11px] text-[#94A3B8] truncate max-w-[200px]">{task.description}</p>
                  )}
                </td>
                <td className="py-3 px-4">
                  <Badge variant="type">{getTypeLabel(task.category)}</Badge>
                </td>
                <td className="py-3 px-4 text-[12px] text-[#64748B]">
                  {formatDateAr(task.dueDate?.slice(0, 10) || "")}
                </td>
                <td className="py-3 px-4">
                  <Badge variant="status">{getStatusLabel(task)}</Badge>
                </td>
                <td className="py-3 px-4">
                  <Badge variant="priority">{getPriorityLabel(task.priority)}</Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {noTimeRows.length > 0 && (
        <div className="border-t border-[#E2E8F0] px-4 py-4">
          <h3 className="text-[13px] font-semibold text-[#475569] mb-3">مهام بدون وقت محدد</h3>
          <div className="space-y-1">
            {noTimeRows.map((task) => (
              <Link
                key={task.id}
                href={`/dashboard/tasks?task=${task.id}`}
                className="flex items-center gap-3 py-2.5 px-3 rounded-lg hover:bg-[#F8FAFC] transition-colors"
              >
                <span className="flex-1 font-medium text-[#0F172A]">{task.title || "بدون عنوان"}</span>
                <Badge variant="type">{getTypeLabel(task.category)}</Badge>
                <Badge variant="status">{getStatusLabel(task)}</Badge>
                <Badge variant="priority">{getPriorityLabel(task.priority)}</Badge>
              </Link>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

function WeekView({
  groups,
  formatTimeAr,
  formatDateAr,
  getTypeLabel,
  getStatusLabel,
  getPriorityLabel,
  todayKey,
}: {
  groups: { key: string; tasks: TaskLite[] }[];
  formatTimeAr: (t?: string | null) => string;
  formatDateAr: (k: string) => string;
  getTypeLabel: (c?: string | null) => string;
  getStatusLabel: (t: TaskLite) => string;
  getPriorityLabel: (p?: string) => string;
  todayKey: string;
}) {
  if (groups.length === 0) {
    return (
      <EmptyState
        icon={<Calendar className="h-12 w-12 text-[#94A3B8]" />}
        title="لا توجد أعمال مجدولة لهذا الأسبوع"
        subtitle="أضف مهام لتظهر هنا"
      />
    );
  }

  return (
    <div className="space-y-6">
      {groups.map(({ key, tasks }) => (
        <section key={key} className="rounded-2xl border border-[#E2E8F0] bg-white overflow-hidden shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
          <div className={`px-4 py-3 border-b border-[#E2E8F0] ${key === todayKey ? "bg-[#EFF6FF]" : "bg-[#F8FAFC]"}`}>
            <h3 className="text-[15px] font-semibold text-[#0F172A]">
              {formatDateAr(key)}
              {key === todayKey && (
                <span className="mr-2 text-[12px] font-medium text-[#0E4A8A]">· اليوم</span>
              )}
            </h3>
          </div>
          <div className="divide-y divide-[#F1F5F9]">
            {tasks.map((task) => (
              <AgendaRow
                key={task.id}
                task={task}
                formatTimeAr={formatTimeAr}
                formatDateAr={formatDateAr}
                getTypeLabel={getTypeLabel}
                getStatusLabel={getStatusLabel}
                getPriorityLabel={getPriorityLabel}
                todayKey={todayKey}
                compact
              />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

function MonthView({
  groups,
  formatTimeAr,
  formatDateAr,
  getTypeLabel,
  getStatusLabel,
  getPriorityLabel,
  todayKey,
}: {
  groups: { key: string; tasks: TaskLite[] }[];
  formatTimeAr: (t?: string | null) => string;
  formatDateAr: (k: string) => string;
  getTypeLabel: (c?: string | null) => string;
  getStatusLabel: (t: TaskLite) => string;
  getPriorityLabel: (p?: string) => string;
  todayKey: string;
}) {
  if (groups.length === 0) {
    return (
      <EmptyState
        icon={<Calendar className="h-12 w-12 text-[#94A3B8]" />}
        title="لا توجد أعمال مجدولة لهذا الشهر"
        subtitle="أضف مهام لتظهر هنا"
      />
    );
  }

  return (
    <div className="space-y-6">
      {groups.map(({ key, tasks }) => (
        <section key={key} className="rounded-2xl border border-[#E2E8F0] bg-white overflow-hidden shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
          <div className={`px-4 py-3 border-b border-[#E2E8F0] ${key === todayKey ? "bg-[#EFF6FF]" : "bg-[#F8FAFC]"}`}>
            <h3 className="text-[15px] font-semibold text-[#0F172A]">
              {formatDateAr(key)}
              {key === todayKey && (
                <span className="mr-2 text-[12px] font-medium text-[#0E4A8A]">· اليوم</span>
              )}
            </h3>
          </div>
          <div className="divide-y divide-[#F1F5F9]">
            {tasks.map((task) => (
              <AgendaRow
                key={task.id}
                task={task}
                formatTimeAr={formatTimeAr}
                formatDateAr={formatDateAr}
                getTypeLabel={getTypeLabel}
                getStatusLabel={getStatusLabel}
                getPriorityLabel={getPriorityLabel}
                todayKey={todayKey}
                compact
              />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

function EmptyState({
  icon,
  title,
  subtitle,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-6 rounded-2xl border border-[#E2E8F0] bg-white">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#F8FAFC] text-[#94A3B8]">
        {icon}
      </div>
      <p className="mt-4 text-[16px] font-semibold text-[#475569]">{title}</p>
      <p className="mt-1 text-[14px] text-[#94A3B8]">{subtitle}</p>
      <Link
        href="/dashboard/tasks"
        className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#0E4A8A] px-4 py-2.5 text-[14px] font-semibold text-white hover:bg-[#0c3d73] transition-colors"
      >
        <Plus className="h-4 w-4" />
        إنشاء مهمة جديدة
      </Link>
    </div>
  );
}
