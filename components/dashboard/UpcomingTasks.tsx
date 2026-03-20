"use client";

import { useState } from "react";
import Link from "next/link";
import { SwipeableTaskCard } from "@/components/ui/SwipeableTaskCard";

type Priority = "high" | "medium" | "low";

interface TaskItem {
  id: string;
  title: string;
  date: string;
  description: string;
  priority: Priority;
  /** من API — يحدد إظهار أرشفة أم استعادة في البطاقة */
  status?: string;
  /** المهمة مشاركة مع المستخدم — لا يستطيع إكمالها/تأجيلها/أرشفتها */
  sharedWithMe?: boolean;
}

const priorityStyles: Record<Priority, string> = {
  high: "bg-orange-100 text-orange-700",
  medium: "bg-blue-100 text-blue-700",
  low: "bg-cyan-100 text-cyan-700",
};

const defaultTasks: TaskItem[] = [
  {
    id: "1",
    title: "مراجعة خطة اليوم",
    date: "اليوم • 9:00 ص",
    description: "مراجعة أولويات المهام وتحديث قائمة العمل.",
    priority: "medium",
  },
  {
    id: "2",
    title: "اجتماع مع فريق العمل",
    date: "اليوم • 11:30 ص",
    description: "مناقشة تقدم المشروع والمهام الحرجة.",
    priority: "high",
  },
  {
    id: "3",
    title: "مكالمة متابعة مع العميل",
    date: "اليوم • 4:15 م",
    description: "تحديث العميل بآخر التغييرات وخطوات التنفيذ التالية.",
    priority: "low",
  },
];

interface UpcomingTasksProps {
  tasks?: TaskItem[];
  /** عند التوفير: زر إضافة مهمة يفتح الفورم بدل الانتقال لصفحة المهام */
  onAddTask?: () => void;
  /** عند إكمال مهمة عبر السحب لليمين — يستدعي API ثم يعيد جلب القائمة */
  onCompleteTask?: (id: string) => void | Promise<void>;
  /** عند أرشفة مهمة (لا حذف فعلي) */
  onArchiveTask?: (id: string) => void | Promise<void>;
  /** تفعيل سلوك السحب (افتراضي: true في صفحة المهام، false في لوحة التحكم) */
  swipeEnabled?: boolean;
}

function EmptyTasksState({ onAddTask }: { onAddTask?: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#E7ECF3] bg-white/60 py-10 px-6 text-center">
      <p className="text-base font-semibold text-[#15314B]">
        يبدو أن يومك خفيف اليوم ✨
      </p>
      <p className="mt-2 text-sm text-[#6C7A89]">
        ابدأ بإضافة مهمة جديدة
      </p>
      {onAddTask ? (
        <button
          type="button"
          onClick={onAddTask}
          className="mt-4 inline-flex items-center justify-center rounded-full bg-[#0E4A8A] px-6 py-2.5 text-sm font-semibold text-white shadow-md transition-all duration-200 hover:bg-[#0c3d73] hover:shadow-lg active:scale-[0.98]"
        >
          إضافة مهمة
        </button>
      ) : (
        <Link
          href="/dashboard/tasks"
          className="mt-4 inline-flex items-center justify-center rounded-full bg-[#0E4A8A] px-6 py-2.5 text-sm font-semibold text-white shadow-md transition-all duration-200 hover:bg-[#0c3d73] hover:shadow-lg active:scale-[0.98]"
        >
          إضافة مهمة
        </Link>
      )}
    </div>
  );
}

export function UpcomingTasks({ tasks = defaultTasks, onAddTask, onCompleteTask, onArchiveTask, swipeEnabled = true }: UpcomingTasksProps) {
  const [removedIds, setRemovedIds] = useState<Set<string>>(new Set());
  const visibleTasks = tasks.filter((t) => !removedIds.has(t.id));
  const isEmpty = visibleTasks.length === 0;
  const [completedIds, setCompletedIds] = useState<Set<string>>(new Set());
  const [justCheckedId, setJustCheckedId] = useState<string | null>(null);

  const toggleComplete = (id: string) => {
    setCompletedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else {
        next.add(id);
        setJustCheckedId(id);
        setTimeout(() => setJustCheckedId(null), 400);
      }
      return next;
    });
  };

  const handleComplete = (id: string) => {
    if (onCompleteTask) {
      setJustCheckedId(id);
      setTimeout(() => setJustCheckedId(null), 400);
      void onCompleteTask(id);
    } else {
      toggleComplete(id);
    }
  };

  const handleDelete = (id: string) => {
    setRemovedIds((prev) => new Set(prev).add(id));
  };

  const handlePostpone = (id: string) => {
    setRemovedIds((prev) => new Set(prev).add(id));
  };

  const handleEdit = (_id: string) => {
    // يمكن لاحقاً فتح مودال أو صفحة تعديل
  };

  return (
    <section aria-label="المهام القادمة" className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-[#15314B]">المهام القادمة</h2>
        {!isEmpty && (
          <Link
            href="/dashboard/tasks"
            className="text-xs font-semibold text-[#0E4A8A] hover:underline"
          >
            عرض الكل
          </Link>
        )}
      </div>

      {isEmpty ? (
        <EmptyTasksState onAddTask={onAddTask} />
      ) : (
      <div className="space-y-3">
        {visibleTasks.map((task) => {
          const isCompleted = onCompleteTask ? false : completedIds.has(task.id);
          const showCheckAnim = justCheckedId === task.id;
          const isSharedWithMe = !!task.sharedWithMe;
          return (
            <SwipeableTaskCard
              key={task.id}
              onComplete={() => { if (!isSharedWithMe) handleComplete(task.id); }}
              onEdit={() => handleEdit(task.id)}
              onPostpone={() => handlePostpone(task.id)}
              onArchive={() => (onArchiveTask ? onArchiveTask(task.id) : handleDelete(task.id))}
              disabled={isCompleted}
              completedStyle={isCompleted}
              priority={task.priority}
              status={task.status === "archived" ? "archived" : "active"}
              hideArchive={task.status === "archived"}
              disableSwipe={!swipeEnabled || isSharedWithMe}
            >
              <article
                className={`flex items-center justify-between gap-3 animate-fadeIn ${
                  isCompleted && showCheckAnim ? "animate-task-completed" : ""
                }`}
              >
                {isSharedWithMe ? (
                  <Link
                    href={`/dashboard/tasks?taskId=${task.id}`}
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#E7ECF3] bg-[#F8FAFC] transition-colors hover:border-[#0E4A8A]/40"
                    aria-label="فتح المهمة"
                  >
                    <span className="block h-3 w-3" />
                  </Link>
                ) : (
                <button
                  type="button"
                  onClick={() => handleComplete(task.id)}
                  aria-label={isCompleted ? "إلغاء إكمال المهمة" : "إكمال المهمة"}
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#E7ECF3] transition-colors ${isCompleted ? "border-[#22C55E] bg-[#22C55E]/10 text-[#22C55E]" : "bg-white hover:border-[#0E4A8A]/40 hover:bg-[#0E4A8A]/5"}`}
                >
                  {isCompleted ? (
                    <span className={showCheckAnim ? "animate-check-pop inline-flex text-sm font-bold" : "inline-flex text-sm font-bold"}>
                      ✓
                    </span>
                  ) : (
                    <span className="block h-3 w-3" />
                  )}
                </button>
                )}
                <div className="flex-1 min-w-0 space-y-0.5 pr-1 text-right">
                  <h3 className={`text-sm font-bold text-[#15314B] transition-[text-decoration,color] duration-200 line-clamp-1 ${isCompleted ? "line-through text-[#6C7A89]" : ""}`}>
                    {task.title}
                  </h3>
                  <p className="text-[11px] font-medium text-[#94A3B8]">
                    {task.date}
                  </p>
                  <p className="line-clamp-2 text-xs leading-snug text-[#94A3B8]">
                    {task.description}
                  </p>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium ${priorityStyles[task.priority]}`}
                >
                  {task.priority === "high"
                    ? "مرتفعة"
                    : task.priority === "medium"
                    ? "متوسطة"
                    : "منخفضة"}
                </span>
              </article>
            </SwipeableTaskCard>
          );
        })}
      </div>
      )}
    </section>
  );
}


