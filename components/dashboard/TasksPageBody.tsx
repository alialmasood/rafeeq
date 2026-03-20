"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import { useSearchParams, useRouter, usePathname } from "next/navigation";
import { TasksPageHeader, type TasksViewMode } from "@/components/dashboard/TasksPageHeader";
import { TasksSummaryBar, type TasksSummaryStats } from "@/components/dashboard/TasksSummaryBar";
import { TasksTabs, type TasksTabId } from "@/components/dashboard/TasksTabs";
import { TasksSearchAndFilters } from "@/components/dashboard/TasksSearchAndFilters";
import { TasksPageContent, type TaskItem } from "@/components/dashboard/TasksPageContent";
import { TasksKanbanView } from "@/components/dashboard/TasksKanbanView";
import { TasksCalendarView } from "@/components/dashboard/TasksCalendarView";
import { TasksHelperPanel, type UpcomingItem, type OverdueItem, type WeeklyProgressStats, type CategoryItem } from "@/components/dashboard/TasksHelperPanel";
import { TaskDetailDrawer, type TaskDetailData } from "@/components/dashboard/TaskDetailDrawer";
import { AddTaskModal, type AddTaskFormData } from "@/components/dashboard/AddTaskModal";
import { PostponeTaskSheet } from "@/components/dashboard/PostponeTaskSheet";
import { ShareTaskModal } from "@/components/dashboard/ShareTaskModal";
import { TotalTasksCount } from "@/components/dashboard/TotalTasksCount";
import { TaskActionToast, useToastAutoDismiss } from "@/components/dashboard/TaskActionToast";
import { getCurrentUserId } from "@/lib/auth-client";

function getYesterdayISO(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return d.toISOString().slice(0, 10);
}

function computeSummaryStats(tasks: TaskItem[]): TasksSummaryStats {
  const yesterdayStr = getYesterdayISO();
  const activeTasks = tasks.filter((t) => t.status === "active");
  return {
    todayCount: activeTasks.filter((t) => t.timeGroup === "today").length,
    yesterdayCount: activeTasks.filter((t) => t.dueDate === yesterdayStr).length,
    overdueCount: activeTasks.filter((t) => t.timeGroup === "overdue").length,
    inProgressCount: activeTasks.length,
    completedCount: tasks.filter((t) => t.status === "completed").length,
    postponedCount: tasks.filter((t) => t.status === "postponed").length,
    archivedCount: tasks.filter((t) => t.status === "archived").length,
  };
}

function computeTodayOutlook(tasks: TaskItem[]): { todayTotal: number; completedToday: number } {
  const todayActive = tasks.filter((t) => t.status === "active" && t.timeGroup === "today");
  const todayCompleted = tasks.filter((t) => t.status === "completed");
  return {
    todayTotal: todayActive.length,
    completedToday: todayCompleted.length,
  };
}

const UPCOMING_GROUPS = ["today", "tomorrow", "this_week"] as const;
const MAX_UPCOMING_DISPLAY = 6;

function computeUpcomingItems(tasks: TaskItem[]): UpcomingItem[] {
  const upcoming = tasks.filter(
    (t) =>
      t.status === "active" &&
      UPCOMING_GROUPS.includes(t.timeGroup as (typeof UPCOMING_GROUPS)[number])
  );
  const sorted = [...upcoming].sort((a, b) => {
    const dateA = a.dueDate || "9999-12-31";
    const dateB = b.dueDate || "9999-12-31";
    if (dateA !== dateB) return dateA.localeCompare(dateB);
    const timeA = a.dueTime || "99:99";
    const timeB = b.dueTime || "99:99";
    return timeA.localeCompare(timeB);
  });
  return sorted.slice(0, MAX_UPCOMING_DISPLAY).map((t) => ({
    id: t.id,
    time: t.date || "—",
    title: t.title || "بدون عنوان",
    priority: t.priority || "medium",
  }));
}

function computeOverdueItems(tasks: TaskItem[]): OverdueItem[] {
  return tasks
    .filter((t) => t.status === "active" && t.timeGroup === "overdue")
    .map((t) => ({
      id: t.id,
      title: t.title || "بدون عنوان",
      due: t.date || "—",
    }));
}

function computeWeeklyProgress(tasks: TaskItem[]): WeeklyProgressStats {
  const totalCount = tasks.length;
  const completedCount = tasks.filter((t) => t.status === "completed").length;
  return { completedCount, totalCount };
}

function computeTodaySuggestion(tasks: TaskItem[]): string {
  const overdue = tasks.filter((t) => t.status === "active" && t.timeGroup === "overdue");
  if (overdue.length > 0) {
    const first = overdue[0];
    return `ابدأ بالمهمة المتأخرة: «${first.title || "بدون عنوان"}» — معالجتها يخفّف التراكم.`;
  }
  const todayIncomplete = tasks.filter(
    (t) => t.status === "active" && t.timeGroup === "today"
  );
  const sortedToday = [...todayIncomplete].sort((a, b) => {
    const timeA = (a.dueTime || "99:99").replace(":", "");
    const timeB = (b.dueTime || "99:99").replace(":", "");
    return timeA.localeCompare(timeB);
  });
  if (sortedToday.length > 0) {
    const first = sortedToday[0];
    return `اقتراح: ابدأ بـ «${first.title || "بدون عنوان"}» — أول مهمة مجدولة لليوم.`;
  }
  const todayTotal = tasks.filter((t) => t.status === "active" && t.timeGroup === "today").length;
  if (todayTotal > 0) {
    return "جميع مهام اليوم مكتملة — راجع مهام الغد أو أضف مهمة جديدة.";
  }
  if (tasks.length === 0) {
    return "أضف مهمة لبدء يومك وتنظيم وقتك.";
  }
  return "راجع قائمة المهام أو أضف مهمة جديدة لليوم.";
}

function computeCategoryItems(tasks: TaskItem[]): CategoryItem[] {
  const byCategory = new Map<string, number>();
  for (const t of tasks.filter((t) => t.status === "active")) {
    const label = t.category && t.category.trim() ? t.category.trim() : "بدون تصنيف";
    byCategory.set(label, (byCategory.get(label) ?? 0) + 1);
  }
  return Array.from(byCategory.entries())
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count);
}

const UPCOMING_TIME_GROUPS = ["tomorrow", "this_week", "later"] as const;
const VALID_TAB_IDS: TasksTabId[] = ["all", "today", "upcoming", "overdue", "completed", "postponed", "archived"];

/** المهام النشطة فقط (للتبويبات: اليوم، القادمة، المتأخرة) */
function isActive(task: TaskItem) {
  return task.status === "active";
}

function filterTasksByTab(tasks: TaskItem[], tab: TasksTabId): TaskItem[] {
  switch (tab) {
    case "today":
      return tasks.filter((t) => isActive(t) && t.timeGroup === "today");
    case "upcoming":
      return tasks.filter(
        (t) => isActive(t) && UPCOMING_TIME_GROUPS.includes(t.timeGroup as (typeof UPCOMING_TIME_GROUPS)[number])
      );
    case "overdue":
      return tasks.filter((t) => isActive(t) && t.timeGroup === "overdue");
    case "completed":
      return tasks.filter((t) => t.status === "completed");
    case "postponed":
      return tasks.filter((t) => t.status === "postponed");
    case "archived":
      return tasks.filter((t) => t.status === "archived");
    case "all":
    case "shared":
    default:
      // المكتملة والمؤرشفة تظهر فقط في تبويباتها — تختفي من «الكل»
      return tasks.filter((t) => t.status !== "completed" && t.status !== "archived");
  }
}

export function TasksPageBody() {
  const [viewMode, setViewMode] = useState<TasksViewMode>("list");
  const [selectedTask, setSelectedTask] = useState<TaskItem | null>(null);
  const [addTaskOpen, setAddTaskOpen] = useState(false);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [tasksLoading, setTasksLoading] = useState(true);
  const actionsRef = useRef<{ complete: (id: string) => void; remove: (id: string) => void } | null>(null);

  const fetchTasks = useCallback(async () => {
    setTasksLoading(true);
    try {
      const uid = getCurrentUserId();
      const headers: HeadersInit = uid ? { "X-User-Id": uid } : {};
      const res = await fetch("/api/tasks", { headers });
      const data = await res.json();
      if (data?.ok && Array.isArray(data.tasks)) {
        setTasks(data.tasks);
      }
    } catch {
      setTasks([]);
    } finally {
      setTasksLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  useEffect(() => {
    const onUpdated = () => fetchTasks();
    window.addEventListener("rafeeq-tasks-updated", onUpdated);
    return () => window.removeEventListener("rafeeq-tasks-updated", onUpdated);
  }, [fetchTasks]);

  const searchParams = useSearchParams();
  const taskIdFromUrl = searchParams.get("taskId");

  useEffect(() => {
    if (!taskIdFromUrl || tasks.length === 0) return;
    const task = tasks.find((t) => t.id === taskIdFromUrl);
    if (task) setSelectedTask(task);
  }, [taskIdFromUrl, tasks]);

  const [editingTask, setEditingTask] = useState<TaskItem | null>(null);
  const [postponeTask, setPostponeTask] = useState<TaskItem | null>(null);
  const [shareTask, setShareTask] = useState<TaskItem | null>(null);
  const [toast, setToast] = useState<{ message: string; onUndo: () => void } | null>(null);

  useToastAutoDismiss(!!toast, () => setToast(null), 6000);
  const router = useRouter();
  const pathname = usePathname();
  const tabFromUrl = searchParams.get("tab") as TasksTabId | null;
  const initialTab = tabFromUrl && VALID_TAB_IDS.includes(tabFromUrl) ? tabFromUrl : "all";
  const [activeTab, setActiveTab] = useState<TasksTabId>(initialTab);

  useEffect(() => {
    if (tabFromUrl && VALID_TAB_IDS.includes(tabFromUrl)) setActiveTab(tabFromUrl);
  }, [tabFromUrl]);

  const handleTabChange = useCallback(
    (id: TasksTabId) => {
      setActiveTab(id);
      const params = new URLSearchParams(searchParams.toString());
      if (id === "all") params.delete("tab");
      else params.set("tab", id);
      const qs = params.toString();
      router.replace(pathname + (qs ? `?${qs}` : ""), { scroll: false });
    },
    [searchParams, pathname, router]
  );

  const handleSaveTask = useCallback(
    async (form: AddTaskFormData) => {
      if (editingTask) {
        const uid = getCurrentUserId();
        const res = await fetch(`/api/tasks/${editingTask.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json", ...(uid ? { "X-User-Id": uid } : {}) },
          body: JSON.stringify(form),
        });
        const data = await res.json();
        if (data?.ok) {
          setEditingTask(null);
          await fetchTasks();
          if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("rafeeq-tasks-updated"));
        }
      } else {
        const uid = getCurrentUserId();
        const res = await fetch("/api/tasks", {
          method: "POST",
          headers: { "Content-Type": "application/json", ...(uid ? { "X-User-Id": uid } : {}) },
          body: JSON.stringify({
            ...form,
            clientCreatedAt: new Date().toISOString(),
          }),
        });
        const data = await res.json();
        if (data?.ok && data.task) {
          await fetchTasks();
          if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("rafeeq-tasks-updated"));
        }
      }
    },
    [fetchTasks, editingTask]
  );

  const deleteTask = useCallback(
    async (id: string) => {
      const uid = getCurrentUserId();
      const res = await fetch(`/api/tasks/${id}`, {
        method: "DELETE",
        headers: uid ? { "X-User-Id": uid } : {},
      });
      const data = await res.json();
      if (data?.ok) {
        await fetchTasks();
        if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("rafeeq-tasks-updated"));
      }
    },
    [fetchTasks]
  );

  const buildTaskBody = useCallback((task: TaskItem, overrides: { status?: string; dueDate?: string; dueTime?: string }) => ({
    title: (task.title || "").trim() || "بدون عنوان",
    description: task.description ?? "",
    category: task.category ?? "",
    priority: task.priority ?? "medium",
    status: (overrides.status ?? task.status) || "active",
    dueDate: overrides.dueDate ?? task.dueDate ?? "",
    dueTime: overrides.dueTime ?? task.dueTime ?? "",
    notes: task.notes ?? "",
  }), []);

  const revertToActive = useCallback(async (task: TaskItem) => {
    const currentTask = tasks.find((t) => t.id === task.id) ?? task;
    const body = buildTaskBody(currentTask, { status: "active" });
    try {
      const uid = getCurrentUserId();
      const res = await fetch(`/api/tasks/${currentTask.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", ...(uid ? { "X-User-Id": uid } : {}) },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (data?.ok) {
        await fetchTasks();
        if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("rafeeq-tasks-updated"));
        setToast({ message: "تم استعادة المهمة", onUndo: () => {} });
      }
    } catch {
      setToast({ message: "فشل استعادة المهمة", onUndo: () => {} });
    }
  }, [fetchTasks, buildTaskBody, tasks]);

  const completeTask = useCallback(
    async (id: string) => {
      const task = tasks.find((t) => t.id === id);
      if (!task) return;
      const body = buildTaskBody(task, { status: "completed" });
      const uid = getCurrentUserId();
      const res = await fetch(`/api/tasks/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", ...(uid ? { "X-User-Id": uid } : {}) },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (data?.ok) {
        await fetchTasks();
        if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("rafeeq-tasks-updated"));
        setToast({ message: "تم إكمال المهمة", onUndo: () => revertToActive(task) });
      }
    },
    [fetchTasks, tasks, buildTaskBody, revertToActive]
  );

  const postponeTaskById = useCallback(
    async (id: string, dateISO: string) => {
      const task = tasks.find((t) => t.id === id);
      if (!task) return;
      const body = { ...buildTaskBody(task, { status: "postponed" }), postponedUntil: dateISO };
      const uid = getCurrentUserId();
      const res = await fetch(`/api/tasks/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", ...(uid ? { "X-User-Id": uid } : {}) },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (data?.ok) {
        await fetchTasks();
        if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("rafeeq-tasks-updated"));
        const today = new Date().toISOString().slice(0, 10);
        const tomorrow = (() => { const d = new Date(); d.setDate(d.getDate() + 1); return d.toISOString().slice(0, 10); })();
        let label = dateISO;
        if (dateISO === today) label = "اليوم";
        else if (dateISO === tomorrow) label = "غدًا";
        else if (/^\d{4}-\d{2}-\d{2}$/.test(dateISO)) {
          const d = new Date(dateISO + "T12:00:00");
          label = d.toLocaleDateString("ar-SA", { weekday: "short", day: "numeric", month: "short" });
        }
        setToast({ message: `تم تأجيل المهمة إلى ${label}`, onUndo: () => revertToActive(task) });
      }
    },
    [fetchTasks, tasks, buildTaskBody, revertToActive]
  );

  const handleArchiveWithToast = useCallback(
    async (id: string) => {
      const task = tasks.find((t) => t.id === id);
      if (!task) return;
      const uid = getCurrentUserId();
      const res = await fetch(`/api/tasks/${id}`, {
        method: "DELETE",
        headers: uid ? { "X-User-Id": uid } : {},
      });
      const data = await res.json();
      if (data?.ok) {
        await fetchTasks();
        if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("rafeeq-tasks-updated"));
        setToast({ message: "تم أرشفة المهمة", onUndo: () => revertToActive(task) });
      }
    },
    [fetchTasks, tasks, revertToActive]
  );

  const handlePermanentDelete = useCallback(
    async (id: string) => {
      try {
        const uid = getCurrentUserId();
        const res = await fetch(`/api/tasks/${id}?permanent=true`, {
          method: "DELETE",
          headers: uid ? { "X-User-Id": uid } : {},
        });
        const data = await res.json();
        if (data?.ok) {
          await fetchTasks();
          if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("rafeeq-tasks-updated"));
          setToast({ message: "تم حذف المهمة نهائياً", onUndo: () => {} });
        } else {
          setToast({ message: data?.error ?? "فشل حذف المهمة", onUndo: () => {} });
        }
      } catch {
        setToast({ message: "فشل حذف المهمة", onUndo: () => {} });
      }
    },
    [fetchTasks]
  );

  const handleDrawerComplete = useCallback(
    async (task: TaskDetailData) => {
      await completeTask(task.id);
      setSelectedTask(null);
    },
    [completeTask]
  );

  const handleDrawerDelete = useCallback(
    async (task: TaskDetailData) => {
      await handleArchiveWithToast(task.id);
      setSelectedTask(null);
    },
    [handleArchiveWithToast]
  );

  const handleEditTask = useCallback((task: TaskItem) => {
    setSelectedTask(null);
    setEditingTask(task);
    setAddTaskOpen(true);
  }, []);

  const handleShareTask = useCallback(
    async (taskId: string, userIds: string[]) => {
      const uid = getCurrentUserId();
      try {
        const res = await fetch(`/api/tasks/${taskId}/share`, {
          method: "POST",
          headers: { "Content-Type": "application/json", ...(uid ? { "X-User-Id": uid } : {}) },
          body: JSON.stringify({ userIds }),
        });
        const data = await res.json();
        if (data?.ok) {
          await fetchTasks();
          if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("rafeeq-tasks-updated"));
          setToast({ message: `تم مشاركة المهمة مع ${userIds.length} عضو`, onUndo: () => {} });
          setShareTask(null);
        } else {
          setToast({ message: data?.error ?? "فشل مشاركة المهمة", onUndo: () => {} });
        }
      } catch {
        setToast({ message: "فشل مشاركة المهمة", onUndo: () => {} });
      }
    },
    [fetchTasks]
  );

  return (
    <>
      <div className="flex flex-col gap-6 w-full min-w-0 max-w-full overflow-x-hidden overflow-hidden">
        <TasksPageHeader
          viewMode={viewMode}
          onViewModeChange={setViewMode}
          onAddTask={() => setAddTaskOpen(true)}
        />
        <TotalTasksCount count={tasks.length} sharedCount={tasks.filter((t) => t.sharedWithMe).length} />
        <TasksSummaryBar stats={computeSummaryStats(tasks)} loading={tasksLoading} />
        <TasksTabs active={activeTab} onChange={handleTabChange} />
        {activeTab === "completed" && (
          <p className="text-[14px] font-medium text-[#64748B] px-0.5" aria-live="polite">
            عرض: المهام المكتملة
          </p>
        )}
        {activeTab === "archived" && (
          <p className="text-[14px] font-medium text-[#64748B] px-0.5" aria-live="polite">
            عرض: المهام المؤرشفة
          </p>
        )}
        <TasksSearchAndFilters />

        <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:gap-6 w-full min-w-0 max-w-full overflow-hidden">
          <main className="min-w-0 flex-1 w-full max-w-full order-1 lg:order-1 overflow-hidden">
            {viewMode === "list" && (
              <TasksPageContent
                tasks={filterTasksByTab(tasks, activeTab)}
                loading={tasksLoading}
                onTaskClick={setSelectedTask}
                onRegisterActions={(a) => {
                  actionsRef.current = a;
                }}
                onAddTask={() => {
                  setEditingTask(null);
                  setAddTaskOpen(true);
                }}
                onArchiveTask={handleArchiveWithToast}
                onEditTask={handleEditTask}
                onCompleteTask={completeTask}
                onPostponeTask={(task) => setPostponeTask(task)}
                onRestoreTask={async (task) => { await revertToActive(task); }}
                onPermanentDeleteTask={handlePermanentDelete}
                onShareTask={(task) => setShareTask(task)}
              />
            )}
            {viewMode === "kanban" && <TasksKanbanView />}
            {viewMode === "calendar" && <TasksCalendarView />}
          </main>
          <TasksHelperPanel
            todayOutlook={computeTodayOutlook(tasks)}
            todayOutlookLoading={tasksLoading}
            upcomingItems={computeUpcomingItems(tasks)}
            upcomingLoading={tasksLoading}
            overdueItems={computeOverdueItems(tasks)}
            overdueLoading={tasksLoading}
            weeklyProgress={computeWeeklyProgress(tasks)}
            weeklyProgressLoading={tasksLoading}
            todaySuggestion={computeTodaySuggestion(tasks)}
            todaySuggestionLoading={tasksLoading}
            categoryItems={computeCategoryItems(tasks)}
            categoryItemsLoading={tasksLoading}
          />
        </div>
      </div>

      <TaskDetailDrawer
        task={selectedTask}
        onClose={() => {
          setSelectedTask(null);
          if (taskIdFromUrl) {
            const params = new URLSearchParams(searchParams.toString());
            params.delete("taskId");
            const qs = params.toString();
            router.replace(pathname + (qs ? `?${qs}` : ""), { scroll: false });
          }
        }}
        onComplete={handleDrawerComplete}
        onDelete={handleDrawerDelete}
        onEdit={(t) => handleEditTask(t as TaskItem)}
        onPostpone={(t) => {
          setPostponeTask(t as TaskItem);
          setSelectedTask(null);
        }}
      />

      <AddTaskModal
        open={addTaskOpen}
        onClose={() => {
          setAddTaskOpen(false);
          setEditingTask(null);
        }}
        onSave={handleSaveTask}
        editTask={editingTask ? { id: editingTask.id, title: editingTask.title, description: editingTask.description, category: editingTask.category, priority: editingTask.priority, status: editingTask.status, dueDate: editingTask.dueDate, dueTime: editingTask.dueTime, notes: editingTask.notes, attachmentUrls: editingTask.attachmentUrls ?? editingTask.attachments } : null}
      />

      <PostponeTaskSheet
        open={!!postponeTask}
        onClose={() => setPostponeTask(null)}
        onSelect={async (dateISO) => {
          if (postponeTask) {
            await postponeTaskById(postponeTask.id, dateISO);
            setPostponeTask(null);
          }
        }}
        taskTitle={postponeTask?.title}
      />

      <ShareTaskModal
        open={!!shareTask}
        onClose={() => setShareTask(null)}
        taskId={shareTask?.id ?? null}
        taskTitle={shareTask?.title}
        onShare={(userIds) => shareTask && handleShareTask(shareTask.id, userIds)}
      />

      <TaskActionToast
        visible={!!toast}
        message={toast?.message ?? ""}
        onUndo={() => { toast?.onUndo(); setToast(null); }}
        onDismiss={() => setToast(null)}
      />
    </>
  );
}
