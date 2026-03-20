"use client";

import { useEffect } from "react";
import { markSharedTaskAsSeen } from "@/components/dashboard/SharedTasksNotification";
import {
  X,
  Calendar,
  Bell,
  Flag,
  RefreshCw,
  FileText,
  Paperclip,
  History,
  Users,
  Check,
  Save,
  Archive,
} from "lucide-react";
import type { TaskCardData } from "@/components/dashboard/TaskCard";
import { TaskUpdatesSection } from "@/components/dashboard/TaskUpdatesSection";

const PRIORITY_LABELS: Record<string, string> = {
  high: "أولوية عالية",
  medium: "أولوية متوسطة",
  low: "أولوية منخفضة",
};
const STATUS_LABELS: Record<string, string> = {
  active: "نشطة",
  completed: "مكتملة",
  postponed: "مؤجلة",
  archived: "مؤرشفة",
  new: "جديدة",
  in_progress: "قيد التنفيذ",
  pending: "معلقة",
};

export interface TaskDetailData extends TaskCardData {
  notes?: string;
  dueDate?: string | null;
  dueTime?: string | null;
  attachments?: string[];
  attachmentUrls?: string[];
  changelog?: { date: string; text: string }[];
  participants?: string[];
  /** لتسلسل الأحداث */
  createdAt?: string | null;
  completedAt?: string | null;
  postponedUntil?: string | null;
  sharedWithMe?: boolean;
  sharedBy?: string | null;
}

const SECTION_DIVIDER = "pb-5 mb-5 border-b border-black/[0.05] last:border-b-0 last:mb-0 last:pb-0";

interface TaskDetailDrawerProps {
  task: TaskDetailData | null;
  onClose: () => void;
  onSave?: (task: TaskDetailData) => void;
  onComplete?: (task: TaskDetailData) => void;
  onDelete?: (task: TaskDetailData) => void;
  onEdit?: (task: TaskDetailData) => void;
  onPostpone?: (task: TaskDetailData) => void;
}

/** شريط معلومات على شكل chip/pill */
function InfoChip({
  icon: Icon,
  children,
  className = "",
}: {
  icon: typeof Calendar;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-2 rounded-full border border-[#E7ECF3]/80 bg-[#F8FAFC] px-3.5 py-2 text-[13px] font-medium text-[#15314B] shadow-sm ${className}`}
    >
      <Icon className="h-4 w-4 shrink-0 text-[#0E4A8A]" strokeWidth={2} />
      {children}
    </span>
  );
}

/** badge الحالة فقط — نشطة / مكتملة / مؤجلة / مؤرشفة */
function StatusBadge({ status }: { status: string }) {
  const label = STATUS_LABELS[status?.toLowerCase?.() ?? ""] ?? status;
  const style =
    status?.toLowerCase() === "completed"
      ? "border-emerald-200 bg-emerald-50 text-emerald-800"
      : status?.toLowerCase() === "postponed"
        ? "border-amber-200 bg-amber-50 text-amber-800"
        : status?.toLowerCase() === "archived"
          ? "border-slate-200 bg-slate-100 text-slate-700"
          : "border-[#0E4A8A]/20 bg-[#EAF7FD] text-[#0E4A8A]";
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-2 text-[13px] font-medium shadow-sm ${style}`}
    >
      <RefreshCw className="h-4 w-4 shrink-0" strokeWidth={2} />
      {label}
    </span>
  );
}

export function TaskDetailDrawer({
  task,
  onClose,
  onSave,
  onComplete,
  onDelete,
  onEdit,
  onPostpone,
}: TaskDetailDrawerProps) {
  const isOpen = !!task;

  useEffect(() => {
    if (isOpen) document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  useEffect(() => {
    if (task?.sharedWithMe && task?.id) markSharedTaskAsSeen(task.id);
  }, [task?.id, task?.sharedWithMe]);

  if (!task) return null;

  const isCompleted = task.status === "completed";

  return (
    <>
      {/* Overlay */}
      <div
        role="presentation"
        className="fixed inset-0 z-50 bg-black/40 transition-opacity duration-300"
        aria-hidden
        onClick={onClose}
      />
      {/* Panel — من اليسار في RTL */}
      <aside
        aria-modal
        aria-label="تفاصيل المهمة"
        role="dialog"
        className="fixed left-0 top-0 bottom-0 z-50 w-full max-w-md flex flex-col bg-white shadow-2xl transition-transform duration-300 ease-out"
        style={{ transform: isOpen ? "translateX(0)" : "translateX(-100%)" }}
        dir="rtl"
      >
        {/* Header — زر الإغلاق فقط */}
        <div className="shrink-0 flex items-center justify-end p-3 border-b border-[#E7ECF3]">
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="flex h-10 w-10 items-center justify-center rounded-full text-[#6C7A89] hover:bg-[#F1F5F9] hover:text-[#15314B] transition-colors"
          >
            <X className="h-5 w-5" strokeWidth={2} />
          </button>
        </div>

        {/* Body — scrollable */}
        <div className="flex-1 overflow-y-auto p-4 space-y-5">
          {/* Hero: العنوان */}
          <header className={`space-y-4 ${SECTION_DIVIDER}`}>
            <h1 className="text-[20px] font-bold leading-[1.5] text-[#15314B] tracking-tight min-w-0">
              {task.title}
            </h1>
            {/* Chips: التاريخ، الأولوية، الحالة (badge)، التذكير — سطر واحد مع تمرير أفقي عند الحاجة */}
            <div className="flex flex-nowrap gap-2 overflow-x-auto pb-1 scrollbar-thin">
              <InfoChip icon={Calendar}>
                {task.date || "—"}
              </InfoChip>
              <InfoChip icon={Flag}>
                {PRIORITY_LABELS[task.priority] ?? task.priority}
              </InfoChip>
              <StatusBadge status={task.status ?? "active"} />
              {task.hasReminder && (
                <InfoChip icon={Bell} className="border-emerald-200 bg-emerald-50/80 text-emerald-800">
                  تذكير مفعّل
                </InfoChip>
              )}
            </div>
          </header>

          {/* 📝 الوصف — يُعرض دائماً */}
          <section className={SECTION_DIVIDER}>
            <h3 className="text-xs font-semibold text-[#6C7A89] uppercase tracking-wide mb-2 flex items-center gap-1.5">
              <FileText className="h-3.5 w-3.5" />
              الوصف
            </h3>
            <p className={`text-[13px] leading-snug ${task.description?.trim() ? "text-[#15314B]" : "text-[#94A3B8] italic"}`}>
              {task.description?.trim() || "لا يوجد وصف"}
            </p>
          </section>

          {(task.notes ?? "").trim() && (
            <section className={SECTION_DIVIDER}>
              <h3 className="text-xs font-semibold text-[#6C7A89] uppercase tracking-wide mb-2 flex items-center gap-1.5">
                <FileText className="h-3.5 w-3.5" />
                الملاحظات
              </h3>
              <p className="text-[13px] text-[#15314B] leading-snug whitespace-pre-wrap">
                {task.notes}
              </p>
            </section>
          )}

          {/* 📎 المرفقات — يُعرض دائماً */}
          <section className={SECTION_DIVIDER}>
            <h3 className="text-xs font-semibold text-[#6C7A89] uppercase tracking-wide mb-2 flex items-center gap-1.5">
              <Paperclip className="h-3.5 w-3.5" />
              المرفقات
            </h3>
            {(task.attachmentUrls ?? task.attachments)?.length ? (
              <ul className="space-y-1">
                {(task.attachmentUrls ?? task.attachments)!.map((urlOrName, i) => (
                  <li key={i} className="text-[13px] text-[#0E4A8A] truncate">
                    {urlOrName.startsWith("/") || urlOrName.startsWith("http") ? (
                      <a href={urlOrName} target="_blank" rel="noopener noreferrer" className="hover:underline">
                        {urlOrName.split("/").pop() ?? urlOrName}
                      </a>
                    ) : (
                      urlOrName
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-[13px] text-[#94A3B8] italic">لا توجد مرفقات</p>
            )}
          </section>

          {(task.changelog?.length ?? 0) > 0 && (
            <section className={SECTION_DIVIDER}>
              <h3 className="text-xs font-semibold text-[#6C7A89] uppercase tracking-wide mb-2 flex items-center gap-1.5">
                <History className="h-3.5 w-3.5" />
                سجل التعديلات
              </h3>
              <ul className="space-y-2">
                {task.changelog!.map((entry, i) => (
                  <li key={i} className="text-[12px] text-[#6C7A89]">
                    <span className="font-medium text-[#15314B]">{entry.date}</span> — {entry.text}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {(task.participants?.length ?? 0) > 0 && (
            <section className={SECTION_DIVIDER}>
              <h3 className="text-xs font-semibold text-[#6C7A89] uppercase tracking-wide mb-2 flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5" />
                المشاركون
              </h3>
              <ul className="flex flex-wrap gap-1.5">
                {task.participants!.map((name, i) => (
                  <li
                    key={i}
                    className="rounded-full bg-[#EAF7FD] px-2.5 py-1 text-[12px] font-medium text-[#0E4A8A]"
                  >
                    {name}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {(task.sharedWithMe && task.sharedBy) && (
            <section className={SECTION_DIVIDER}>
              <h3 className="text-xs font-semibold text-[#6C7A89] uppercase tracking-wide mb-2">
                مشاركة
              </h3>
              <p className="text-[14px] font-medium text-[#0E4A8A]">
                مهمة مشتركة وصلت لك من <span className="font-bold">{task.sharedBy}</span>
              </p>
            </section>
          )}
          {task.sharedWith && !task.sharedWithMe && (
            <section className={SECTION_DIVIDER}>
              <h3 className="text-xs font-semibold text-[#6C7A89] uppercase tracking-wide mb-2">
                مشاركة
              </h3>
              <p className="text-[13px] text-[#0E4A8A]">مُسنَد إلى: {task.sharedWith}</p>
            </section>
          )}

          {/* سلسلة أحداث المهمة — إنشاء، إسناد، تأجيل، إكمال */}
          <section className={SECTION_DIVIDER}>
            <h3 className="text-xs font-semibold text-[#6C7A89] uppercase tracking-wide mb-2 flex items-center gap-1.5">
              <History className="h-3.5 w-3.5" />
              سلسلة أحداث المهمة
            </h3>
            <ul className="space-y-2">
              {[
                { label: "إنشاء المهمة", style: "bg-[#0E4A8A]/10 text-[#0E4A8A]" },
                ...(task.sharedWith ? [{ label: `إسناد المهمة إلى ${task.sharedWith}`, style: "bg-[#0E4A8A]/10 text-[#0E4A8A]" }] : []),
                ...(task.status === "postponed" && (task as TaskDetailData).postponedUntil
                  ? [{ label: `تأجيل المهمة إلى ${(task as TaskDetailData).postponedUntil}`, style: "bg-amber-100 text-amber-800" }]
                  : []),
                ...(task.status === "completed" ? [{ label: "إكمال المهمة", style: "bg-emerald-100 text-emerald-800" }] : []),
              ].map((event, i) => (
                <li key={i} className="text-[13px] text-[#15314B] flex items-center gap-2">
                  <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${event.style}`}>
                    {i + 1}
                  </span>
                  {event.label}
                </li>
              ))}
            </ul>
          </section>

          {/* أين وصلت المهمة — للمالك والمشاركين (المشارك يستطيع فقط الإضافة هنا) */}
          {task.sharedWithMe && (
            <p className="text-[12px] text-[#64748B] mb-2">بصفتك مشاركاً، يمكنك إضافة تحديثات عن تقدّم المهمة فقط.</p>
          )}
          <TaskUpdatesSection taskId={task.id} />
        </div>

        {/* Footer — للمالك فقط: إكمال، تعديل، أرشفة. المشارك يرى سلسلة الأحداث فقط */}
        {!task.sharedWithMe && (
        <div className="shrink-0 flex flex-col gap-3 p-4 border-t border-[#E7ECF3] bg-[#F8FAFC]/80">
          {/* Primary: إكمال المهمة — أكبر وأوضح */}
          {!isCompleted && onComplete && (
            <button
              type="button"
              onClick={() => onComplete(task)}
              className="flex items-center justify-center gap-2 rounded-xl bg-[#0E4A8A] py-3.5 text-[15px] font-bold text-white shadow-md transition-all hover:bg-[#0c3d73] active:scale-[0.99]"
            >
              <Check className="h-5 w-5" strokeWidth={2.5} />
              إكمال المهمة
            </button>
          )}
          {/* Secondary: تعديل — إطار، حجم متوسط */}
          {onEdit && (
            <button
              type="button"
              onClick={() => { onEdit(task); onClose(); }}
              className="flex items-center justify-center gap-2 rounded-xl border-2 border-[#0E4A8A] bg-white py-2.5 text-[14px] font-semibold text-[#0E4A8A] transition-colors hover:bg-[#EAF7FD]"
            >
              <Save className="h-4 w-4" strokeWidth={2} />
              تعديل
            </button>
          )}
          {onSave && !onEdit && (
            <button
              type="button"
              onClick={() => onSave?.(task)}
              className="flex items-center justify-center gap-2 rounded-xl border-2 border-[#0E4A8A] bg-white py-2.5 text-[14px] font-semibold text-[#0E4A8A] transition-colors hover:bg-[#EAF7FD]"
            >
              <Save className="h-4 w-4" strokeWidth={2} />
              حفظ التعديلات
            </button>
          )}
          {/* Ghost: أرشفة — بسيط، أقل بروزاً */}
          <button
            type="button"
            onClick={() => onDelete?.(task)}
            className="flex items-center justify-center gap-2 rounded-xl py-2 text-[13px] font-medium text-[#64748B] transition-colors hover:bg-[#F1F5F9] hover:text-[#475569]"
            aria-label="أرشفة المهمة"
          >
            <Archive className="h-4 w-4" strokeWidth={2} />
            أرشفة
          </button>
        </div>
        )}
      </aside>
    </>
  );
}
