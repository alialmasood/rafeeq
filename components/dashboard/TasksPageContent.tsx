"use client";

import { useState, useMemo, useCallback, useEffect } from "react";
import { SwipeableTaskCard } from "@/components/ui/SwipeableTaskCard";
import { TaskCard, type TaskCardData } from "@/components/dashboard/TaskCard";

export type TimeGroupId = "overdue" | "today" | "tomorrow" | "this_week" | "later";

export interface TaskItem extends TaskCardData {
  timeGroup: TimeGroupId;
  notes?: string;
  dueDate?: string | null;
  dueTime?: string | null;
  /** مرفقات المهمة (مسارات بعد الرفع) — من API كـ attachmentUrls */
  attachments?: string[];
  attachmentUrls?: string[];
  changelog?: { date: string; text: string }[];
  participants?: string[];
  sharedWithMe?: boolean;
  sharedBy?: string | null;
}

const TIME_GROUP_ORDER: TimeGroupId[] = [
  "overdue",
  "today",
  "tomorrow",
  "this_week",
  "later",
];

const TIME_GROUP_LABELS: Record<TimeGroupId, string> = {
  overdue: "متأخرة",
  today: "اليوم",
  tomorrow: "غدًا",
  this_week: "هذا الأسبوع",
  later: "لاحقًا",
};

const allTasks: TaskItem[] = [
  {
    id: "0",
    title: "تسليم التقرير الشهري",
    date: "أمس • 5:00 م",
    description: "كان موعد التسليم أمس.",
    priority: "high",
    status: "pending",
    timeGroup: "overdue",
    category: "تقارير",
    hasAttachment: true,
  },
  {
    id: "1",
    title: "مراجعة خطة اليوم",
    date: "اليوم • 9:00 ص",
    description: "مراجعة أولويات المهام وتحديث قائمة العمل.",
    priority: "medium",
    status: "in_progress",
    timeGroup: "today",
    category: "يوميات",
    hasReminder: true,
  },
  {
    id: "2",
    title: "اجتماع مع فريق العمل",
    date: "اليوم • 11:30 ص",
    description: "مناقشة تقدم المشروع والمهام الحرجة.",
    priority: "high",
    status: "new",
    timeGroup: "today",
    category: "اجتماعات",
    sharedWith: "فريق التطوير",
    hasComments: true,
    notes: "تحضير نقاط الاجتماع مسبقاً.\nمراجعة التقرير الربع سنوي.",
    attachments: ["جدول_الأعمال.pdf", "التقرير_Q1.docx"],
    changelog: [
      { date: "اليوم 8:00 ص", text: "إنشاء المهمة" },
      { date: "أمس", text: "تحديث الموعد" },
    ],
    participants: ["أحمد", "سارة", "فريق التطوير"],
  },
  {
    id: "3",
    title: "مكالمة متابعة مع العميل",
    date: "اليوم • 4:15 م",
    description: "تحديث العميل بآخر التغييرات وخطوات التنفيذ التالية.",
    priority: "low",
    status: "new",
    timeGroup: "today",
    category: "متابعة",
  },
  {
    id: "4",
    title: "إنهاء تقرير الربع الأول",
    date: "غداً • 10:00 ص",
    description: "مراجعة الأرقام وإرسال التقرير للإدارة.",
    priority: "high",
    status: "in_progress",
    timeGroup: "tomorrow",
    category: "تقارير",
    progress: 65,
  },
  {
    id: "5",
    title: "تحضير عرض التقديم",
    date: "غداً • 2:00 م",
    description: "إعداد الشرائح للمؤتمر القادم.",
    priority: "medium",
    status: "new",
    timeGroup: "tomorrow",
    category: "عروض",
    hasAttachment: true,
    hasReminder: true,
  },
  {
    id: "6",
    title: "رد على رسائل البريد",
    date: "الأربعاء • 9:30 ص",
    description: "الرد على الرسائل المعلقة والمتابعات.",
    priority: "low",
    status: "pending",
    timeGroup: "this_week",
    category: "بريد",
  },
  {
    id: "7",
    title: "مراجعة الأهداف الربع القادم",
    date: "الشهر القادم",
    description: "تخطيط المهام والأولويات.",
    priority: "low",
    status: "new",
    timeGroup: "later",
  },
];

function EmptyTasksState({ onAddTask }: { onAddTask?: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl bg-white py-14 px-6 text-center min-w-0 max-w-full shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
      <p className="text-[18px] font-semibold leading-[1.4] text-[var(--text-primary)]">
        لا توجد مهام
      </p>
      <p className="mt-2 text-[14px] font-normal leading-[1.6] text-[var(--text-secondary)] max-w-[260px]">
        ابدأ بإضافة مهمة جديدة لتنظيم يومك
      </p>
      <button
        type="button"
        onClick={onAddTask}
        className="mt-6 inline-flex items-center justify-center rounded-full bg-[#0E4A8A] px-6 py-3 text-[15px] font-semibold text-white shadow-sm transition-all duration-200 hover:bg-[#0c3d73] active:scale-[0.98] min-h-[48px] touch-manipulation"
      >
        إضافة مهمة
      </button>
    </div>
  );
}

export function TasksListSkeleton() {
  return (
    <section aria-label="تحميل المهام" className="space-y-6 min-w-0 max-w-full" id="tasks-list">
      {[1, 2, 3].map((g) => (
        <div key={g} className="space-y-3 min-w-0 max-w-full">
          <div className="flex items-center justify-between gap-2">
            <div className="h-4 w-24 rounded-full bg-[#E7ECF3] animate-pulse" />
            <div className="h-5 w-8 rounded-full bg-[#E7ECF3] animate-pulse" />
          </div>
          <div className="space-y-3">
            {[1, 2].map((i) => (
              <div
                key={i}
                className="flex gap-3 rounded-2xl bg-white p-4 shadow-[0_1px_3px_rgba(0,0,0,0.04)]"
              >
                <div className="h-9 w-9 shrink-0 rounded-full bg-[#E7ECF3] animate-pulse" />
                <div className="flex-1 min-w-0 space-y-2">
                  <div className="h-4 w-3/4 rounded bg-[#E7ECF3] animate-pulse" />
                  <div className="h-3 w-full rounded bg-[#E7ECF3]/80 animate-pulse" />
                  <div className="h-3 w-1/2 rounded bg-[#E7ECF3]/60 animate-pulse" />
                </div>
                <div className="h-9 w-9 shrink-0 rounded-full bg-[#E7ECF3] animate-pulse" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </section>
  );
}

function groupTasksByTime(tasks: TaskItem[]): Map<TimeGroupId, TaskItem[]> {
  const map = new Map<TimeGroupId, TaskItem[]>();
  for (const id of TIME_GROUP_ORDER) {
    map.set(id, []);
  }
  for (const task of tasks) {
    const list = map.get(task.timeGroup);
    if (list) list.push(task);
  }
  return map;
}

export interface TasksPageContentProps {
  tasks?: TaskItem[];
  loading?: boolean;
  onTaskClick?: (task: TaskItem) => void;
  onRegisterActions?: (actions: { complete: (id: string) => void; remove: (id: string) => void }) => void;
  onAddTask?: () => void;
  /** أرشفة المهمة (لا حذف فعلي) */
  onArchiveTask?: (id: string) => void;
  onEditTask?: (task: TaskItem) => void;
  /** عند الإكمال عبر API يتم إعادة جلب القائمة وتحديث الواجهة */
  onCompleteTask?: (id: string) => void | Promise<void>;
  /** فتح شيت تأجيل المهمة لاختيار التاريخ الجديد */
  onPostponeTask?: (task: TaskItem) => void;
  /** استعادة المهمة المكتملة/المؤجلة إلى نشطة */
  onRestoreTask?: (task: TaskItem) => void;
  /** حذف المهمة حذفاً نهائياً من قاعدة البيانات */
  onPermanentDeleteTask?: (id: string) => void;
  /** فتح نافذة مشاركة/إسناد المهمة إلى عضو من الفريق */
  onShareTask?: (task: TaskItem) => void;
}

export function TasksPageContent({ tasks: tasksProp, loading, onTaskClick, onRegisterActions, onAddTask, onArchiveTask, onEditTask, onCompleteTask, onPostponeTask, onRestoreTask, onPermanentDeleteTask, onShareTask }: TasksPageContentProps) {
  const [removedIds, setRemovedIds] = useState<Set<string>>(new Set());
  const tasksSource = tasksProp ?? allTasks;
  const visibleTasks = tasksSource.filter((t) => !removedIds.has(t.id));
  const isEmpty = visibleTasks.length === 0;
  const [completedIds, setCompletedIds] = useState<Set<string>>(new Set());
  const [justCheckedId, setJustCheckedId] = useState<string | null>(null);
  const isCompletedFromServer = (task: TaskItem) => task.status === "completed";

  const tasksByGroup = useMemo(
    () => groupTasksByTime(visibleTasks),
    [visibleTasks]
  );

  const toggleComplete = useCallback((id: string) => {
    setCompletedIds((prev) => {
      const next = new Set(prev);
      const adding = !next.has(id);
      if (adding) next.add(id);
      else next.delete(id);
      if (adding) {
        setJustCheckedId(id);
        setTimeout(() => setJustCheckedId(null), 400);
      }
      return next;
    });
  }, []);

  const handleComplete = useCallback(
    (id: string) => {
      if (onCompleteTask) {
        setJustCheckedId(id);
        setTimeout(() => setJustCheckedId(null), 400);
        void onCompleteTask(id);
      } else {
        toggleComplete(id);
      }
    },
    [onCompleteTask, toggleComplete]
  );

  const handleArchive = useCallback(
    (id: string) => {
      onArchiveTask?.(id);
    },
    [onArchiveTask]
  );

  const handlePostpone = useCallback(
    (task: TaskItem) => {
      if (onPostponeTask) onPostponeTask(task);
      else setRemovedIds((prev) => new Set(prev).add(task.id));
    },
    [onPostponeTask]
  );

  const handleEdit = useCallback(
    (task: TaskItem) => {
      onEditTask?.(task);
    },
    [onEditTask]
  );

  useEffect(() => {
    onRegisterActions?.({
      complete: (id: string) => (onCompleteTask ? void onCompleteTask(id) : toggleComplete(id)),
      remove: handleArchive,
    });
  }, [onRegisterActions, onCompleteTask, toggleComplete, handleArchive]);

  const renderTaskCard = (task: TaskItem) => {
    const isCompleted = onCompleteTask ? isCompletedFromServer(task) : completedIds.has(task.id);
    const showCheckAnim = justCheckedId === task.id;
    const canRestore = (task.status === "completed" || task.status === "postponed" || task.status === "archived") && !!onRestoreTask;
    return (
      <SwipeableTaskCard
        key={task.id}
        onComplete={() => (task.status === "completed" && onRestoreTask ? onRestoreTask(task) : handleComplete(task.id))}
        onEdit={() => handleEdit(task)}
        onPostpone={() => handlePostpone(task)}
        onArchive={() => handleArchive(task.id)}
        onRestore={canRestore ? () => onRestoreTask!(task) : undefined}
        hideArchive={task.status === "archived"}
        restoreOnSwipeRight={(task.status === "completed" || task.status === "postponed") && !!onRestoreTask}
        disabled={isCompleted && !canRestore}
        completedStyle={isCompleted}
        status={task.timeGroup === "overdue" ? "pending" : task.status}
        priority={task.priority}
        disableSwipe={!!task.sharedWithMe}
      >
        <TaskCard
          task={task}
          isCompleted={isCompleted}
          showCheckAnim={showCheckAnim}
          onCompleteAction={() => (task.status === "completed" && onRestoreTask ? onRestoreTask(task) : handleComplete(task.id))}
          onEditAction={() => handleEdit(task)}
          onPostponeAction={() => handlePostpone(task)}
          onDeleteAction={() => handleArchive(task.id)}
          onArchiveAction={() => handleArchive(task.id)}
          onOpenDetailsAction={onTaskClick ? () => onTaskClick(task) : undefined}
          onRestoreAction={canRestore ? () => onRestoreTask!(task) : undefined}
          onPermanentDeleteAction={onPermanentDeleteTask ? () => onPermanentDeleteTask(task.id) : undefined}
          onShareAction={onShareTask ? () => onShareTask(task) : undefined}
        />
      </SwipeableTaskCard>
    );
  };

  if (loading) {
    return (
      <section aria-label="قائمة المهام" className="space-y-6 w-full min-w-0 max-w-full overflow-hidden" id="tasks-list">
        <div className="flex flex-col items-center justify-center py-12 text-[#6C7A89] text-[14px]">
          جاري تحميل المهام...
        </div>
      </section>
    );
  }

  return (
    <section aria-label="قائمة المهام" className="space-y-6 w-full min-w-0 max-w-full overflow-hidden" id="tasks-list">
      {isEmpty ? (
        <EmptyTasksState onAddTask={onAddTask} />
      ) : (
        <div className="space-y-6 w-full min-w-0 max-w-full overflow-hidden">
          {TIME_GROUP_ORDER.map((groupId) => {
            const tasks = tasksByGroup.get(groupId) ?? [];
            if (tasks.length === 0) return null;
            const label = TIME_GROUP_LABELS[groupId];
            const isOverdue = groupId === "overdue";
            return (
              <div key={groupId} className="space-y-2.5 w-full min-w-0 max-w-full overflow-hidden">
                <div className="flex items-center justify-between gap-2 px-0.5 min-w-0">
                  <h3
                    className={`text-xs font-semibold uppercase tracking-wide truncate ${
                      isOverdue ? "text-amber-600" : "text-[#6C7A89]"
                    }`}
                  >
                    {label}
                  </h3>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium ${
                      isOverdue
                        ? "bg-amber-100 text-amber-700"
                        : "bg-[#E7ECF3] text-[#6C7A89]"
                    }`}
                  >
                    {tasks.length}
                  </span>
                </div>
                <div className="space-y-3 w-full min-w-0 max-w-full overflow-hidden">
                  {tasks.map((task) => renderTaskCard(task))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
