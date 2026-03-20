"use client";

import { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import {
  Paperclip,
  Bell,
  MessageSquare,
  MoreHorizontal,
  Check,
  FileText,
  Pencil,
  RefreshCw,
  Flag,
  Copy,
  Clock,
  UserPlus,
  Archive,
  Trash2,
  RotateCcw,
  Send,
} from "lucide-react";

export type TaskPriority = "high" | "medium" | "low";
export type TaskStatus = "new" | "in_progress" | "pending" | "completed" | "active" | "postponed" | "archived";

export interface TaskCardData {
  id: string;
  title: string;
  date: string;
  description: string;
  priority: TaskPriority;
  status: TaskStatus;
  category?: string;
  sharedWith?: string | null;
  /** المهمة مشاركة مع المستخدم الحالي */
  sharedWithMe?: boolean;
  /** اسم من شارك المهمة (مالك المهمة) */
  sharedBy?: string | null;
  hasAttachment?: boolean;
  hasReminder?: boolean;
  hasComments?: boolean;
  progress?: number | null;
}

const PRIORITY_STYLES: Record<TaskPriority, string> = {
  high: "bg-amber-50 text-amber-800",
  medium: "bg-blue-50 text-blue-800",
  low: "bg-slate-100 text-slate-600",
};

const PRIORITY_LABELS: Record<TaskPriority, string> = {
  high: "عالية",
  medium: "متوسطة",
  low: "منخفضة",
};

const STATUS_STYLES: Record<TaskStatus, string> = {
  new: "bg-blue-50 text-blue-800",
  active: "bg-blue-50 text-blue-800",
  in_progress: "bg-violet-50 text-violet-700",
  pending: "bg-orange-50 text-orange-700",
  completed: "bg-emerald-50 text-emerald-800",
  postponed: "bg-amber-50 text-amber-700",
  archived: "bg-slate-100 text-slate-600",
};

const STATUS_LABELS: Record<TaskStatus, string> = {
  new: "جديدة",
  active: "نشطة",
  in_progress: "قيد التنفيذ",
  pending: "معلقة",
  completed: "مكتملة",
  postponed: "مؤجلة",
  archived: "مؤرشفة",
};

export type TaskCardAction =
  | "edit"
  | "copy"
  | "postpone"
  | "share"
  | "shareWhatsApp"
  | "archive"
  | "restore"
  | "delete";

const MENU_ITEMS: { id: TaskCardAction; label: string; icon: typeof FileText; danger?: boolean }[] = [
  { id: "edit", label: "تعديل المهمة", icon: Pencil },
  { id: "copy", label: "نسخ المهمة", icon: Copy },
  { id: "postpone", label: "تأجيل", icon: Clock },
  { id: "share", label: "مشاركة / إسناد", icon: UserPlus },
  { id: "shareWhatsApp", label: "إرسال واتساب", icon: Send },
  { id: "archive", label: "أرشفة", icon: Archive },
  { id: "restore", label: "استعادة", icon: RotateCcw },
  { id: "delete", label: "حذف المهمة", icon: Trash2, danger: true },
];

interface TaskCardProps {
  task: TaskCardData;
  isCompleted: boolean;
  showCheckAnim?: boolean;
  onCompleteAction: () => void;
  onEditAction: () => void;
  onPostponeAction: () => void;
  onDeleteAction: () => void;
  /** فتح التفاصيل عند النقر على البطاقة (لا يظهر في قائمة النقاط الثلاث) */
  onOpenDetailsAction?: () => void;
  onCopyAction?: () => void;
  onShareAction?: () => void;
  onArchiveAction?: () => void;
  /** استعادة المهمة (مكتملة/مؤجلة/مؤرشفة) إلى نشطة — يظهر في القائمة عند الحاجة */
  onRestoreAction?: () => void;
  /** حذف المهمة حذفاً نهائياً من قاعدة البيانات — يختلف عن الأرشفة */
  onPermanentDeleteAction?: () => void;
}

export function TaskCard({
  task,
  isCompleted,
  showCheckAnim = false,
  onCompleteAction,
  onEditAction,
  onPostponeAction,
  onDeleteAction,
  onOpenDetailsAction,
  onCopyAction,
  onShareAction,
  onArchiveAction,
  onRestoreAction,
  onPermanentDeleteAction,
}: TaskCardProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuDropdownRef = useRef<HTMLDivElement>(null);
  const MENU_WIDTH = 180;
  const EDGE_PADDING = 8;
  const [menuPosition, setMenuPosition] = useState<{ top: number; right?: number; left?: number }>({ top: 0, right: 0 });

  useEffect(() => {
    if (!menuOpen || !triggerRef.current || typeof window === "undefined") return;
    const rect = triggerRef.current.getBoundingClientRect();
    const top = rect.bottom + 4;
    // RTL: القائمة تفتح لليسار من الزر. إن خرجت عن حافة الشاشة نثبتها من جهة اليسار.
    if (rect.left >= MENU_WIDTH + EDGE_PADDING) {
      setMenuPosition({ top, right: window.innerWidth - rect.left, left: undefined });
    } else {
      setMenuPosition({ top, left: EDGE_PADDING, right: undefined });
    }
  }, [menuOpen]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      const target = e.target as Node;
      const inTrigger = triggerRef.current?.contains(target);
      const inDropdown = menuDropdownRef.current?.contains(target);
      if (!inTrigger && !inDropdown) setMenuOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const hasMeta =
    task.hasAttachment || task.hasReminder || task.hasComments || (task.progress != null && task.progress > 0);
  const displayStatus = isCompleted ? "completed" : task.status;
  /** المهمة المشتركة: المشارك يستطيع فقط فتحها والكتابة في سلسلة الأحداث — لا حذف/تأجيل/أرشفة/إكمال */
  const isSharedWithMe = !!task.sharedWithMe;

  return (
    <article
      className={`flex items-stretch gap-3 min-w-0 w-full max-w-full overflow-hidden animate-fadeIn ${
        isCompleted && showCheckAnim ? "animate-task-completed" : ""
      }`}
      dir="rtl"
    >
      {/* دائرة الإنجاز — المهام المشتركة: لا إكمال، النقر يفتح التفاصيل */}
      <button
        type="button"
        onClick={isSharedWithMe ? (onOpenDetailsAction ?? (() => {})) : onCompleteAction}
        aria-label={isSharedWithMe ? "فتح التفاصيل" : isCompleted ? "إلغاء إكمال المهمة" : "إكمال المهمة"}
        className={`
          mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full min-h-[28px] min-w-[28px] touch-manipulation
          transition-all duration-300 ease-out
          ${isCompleted
            ? "border-2 border-emerald-500 bg-emerald-500 text-white shadow-sm"
            : isSharedWithMe
              ? "border-2 border-[#E7ECF3] bg-[#F8FAFC] cursor-pointer"
              : "border-2 border-[#E7ECF3] bg-white hover:border-[#0E4A8A]/40 hover:bg-[#0E4A8A]/5"
          }
        `}
      >
        {isCompleted && !isSharedWithMe ? (
          <span className={showCheckAnim ? "animate-check-pop inline-flex" : "inline-flex"}>
            <Check className="h-3 w-3" strokeWidth={3} />
          </span>
        ) : (
          <span className="block h-2 w-2 rounded-full" />
        )}
      </button>

      {/* المحتوى — قابل للنقر للتفاصيل */}
      <div
        role="button"
        tabIndex={0}
        onClick={() => onOpenDetailsAction?.()}
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && onOpenDetailsAction?.()}
        className="flex-1 min-w-0 space-y-1 text-right cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0E4A8A]/40 focus-visible:ring-offset-1 rounded-lg overflow-hidden"
      >
        <div className="flex items-start gap-2 min-w-0">
          <h3
            className={`flex-1 min-w-0 text-[16px] font-semibold leading-[1.45] text-[var(--text-primary)] transition-[text-decoration,color] duration-200 break-words ${
              isCompleted ? "line-through text-[var(--text-secondary)]" : ""
            }`}
          >
            {task.title}
          </h3>
          <span
            className={`shrink-0 rounded-full px-2 py-1 text-[12px] font-medium leading-none ${PRIORITY_STYLES[task.priority]}`}
          >
            {PRIORITY_LABELS[task.priority]}
          </span>
        </div>
        <div className="mt-2 pt-2 border-t border-[rgba(0,0,0,0.04)] min-w-0 space-y-1">
        {task.description && (
          <p className="line-clamp-2 text-[14px] leading-[1.6] text-[var(--text-secondary)] break-words">
            {task.description}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12px] leading-[1.4] text-[var(--text-meta)] min-w-0">
          <span className="shrink-0">{task.date}</span>
          {task.category && (
            <>
              <span className="shrink-0 opacity-60">|</span>
              <span className="truncate max-w-[120px]">{task.category}</span>
            </>
          )}
          {task.hasAttachment && (
            <>
              <span className="shrink-0 opacity-60">|</span>
              <span title="مرفق">
                <Paperclip className="h-3.5 w-3.5 inline-block align-middle shrink-0" strokeWidth={2} />
              </span>
            </>
          )}
          {task.sharedWithMe && task.sharedBy && (
            <>
              <span className="shrink-0 opacity-60">|</span>
              <span className="text-[#0E4A8A]/80 truncate max-w-[140px]" title={`مهمة مشتركة من ${task.sharedBy}`}>
                مشاركة من {task.sharedBy}
              </span>
            </>
          )}
          {task.sharedWith && !task.sharedWithMe && (
            <>
              <span className="shrink-0 opacity-60">|</span>
              <span className="text-[#0E4A8A]/80 truncate max-w-[100px]">{task.sharedWith}</span>
            </>
          )}
        </div>
        {hasMeta && (task.hasReminder || task.hasComments || (task.progress != null && task.progress > 0)) && (
          <div className="flex items-center gap-2 pt-1 min-w-0">
            {task.hasReminder && (
              <span className="text-[#94A3B8] shrink-0" title="تذكير">
                <Bell className="h-3.5 w-3.5" strokeWidth={2} />
              </span>
            )}
            {task.hasComments && (
              <span className="text-[#94A3B8] shrink-0" title="تعليقات">
                <MessageSquare className="h-3.5 w-3.5" strokeWidth={2} />
              </span>
            )}
            {task.progress != null && task.progress > 0 && (
              <div className="flex-1 min-w-0 max-w-[100px]">
                <div className="h-1.5 w-full rounded-full bg-[#E7ECF3] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#0E4A8A]/60 transition-all duration-300"
                    style={{ width: `${Math.min(100, task.progress)}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        )}
        </div>
      </div>

      {/* الحالة + قائمة المزيد */}
      <div className="flex shrink-0 flex-col items-end gap-2">
        <span
          className={`rounded-full px-2 py-1 text-[12px] font-medium leading-none whitespace-nowrap ${STATUS_STYLES[displayStatus]}`}
        >
          {STATUS_LABELS[displayStatus]}
        </span>
        <div className="relative" ref={menuRef}>
          <button
            ref={triggerRef}
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            aria-label="المزيد من الإجراءات"
            aria-expanded={menuOpen}
            aria-haspopup="menu"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#6C7A89] transition-colors hover:bg-[#E7ECF3] hover:text-[#15314B] touch-manipulation"
          >
            <MoreHorizontal className="h-4 w-4" strokeWidth={2} />
          </button>
          {menuOpen &&
            typeof document !== "undefined" &&
            createPortal(
              <div
                ref={menuDropdownRef}
                className="fixed z-[9999] min-w-[180px] max-w-[min(180px,90vw)] rounded-xl bg-white py-1 shadow-[0_6px_20px_rgba(0,0,0,0.08)]"
                role="menu"
                dir="rtl"
                style={{
                  top: menuPosition.top,
                  ...(menuPosition.right != null
                    ? { right: menuPosition.right, left: "auto" }
                    : { left: menuPosition.left, right: "auto" }),
                }}
              >
                {(isSharedWithMe
                  ? MENU_ITEMS.filter((m) => m.id === "copy" || m.id === "shareWhatsApp")
                  : MENU_ITEMS
                ).map((item) => {
                  const Icon = item.icon;
                  const handleClick = () => {
                    setMenuOpen(false);
                    switch (item.id) {
                    case "edit":
                      onEditAction();
                      break;
                    case "copy": {
                      const parts = [task.title];
                      if (task.description?.trim()) parts.push(task.description.trim());
                      if (task.date) parts.push(`📅 ${task.date}`);
                      const text = parts.join("\n\n");
                      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
                        navigator.clipboard.writeText(text).catch(() => {});
                      }
                      onCopyAction?.();
                      break;
                    }
                    case "postpone":
                      onPostponeAction();
                      break;
                    case "share":
                      onShareAction?.();
                      break;
                    case "shareWhatsApp": {
                      const parts = [task.title];
                      if (task.description?.trim()) parts.push(task.description.trim());
                      if (task.date) parts.push(`📅 ${task.date}`);
                      const text = parts.join("\n\n");
                      const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
                      if (typeof window !== "undefined") window.open(url, "_blank", "noopener,noreferrer");
                      break;
                    }
                    case "archive":
                      (onArchiveAction ?? onDeleteAction)();
                      break;
                    case "restore":
                      onRestoreAction?.();
                      break;
                    case "delete":
                      onPermanentDeleteAction?.();
                      break;
                    }
                  };
                  const showRestore = item.id === "restore" && (task.status === "completed" || task.status === "postponed" || task.status === "archived") && onRestoreAction;
                  const showArchive = item.id === "archive" && task.status !== "archived";
                  const showDelete = item.id === "delete" && !!onPermanentDeleteAction;
                  if (isSharedWithMe && item.id !== "copy" && item.id !== "shareWhatsApp") return null;
                  if (item.id === "restore" && !showRestore) return null;
                  if (item.id === "archive" && !showArchive) return null;
                  if (item.id === "delete" && !showDelete) return null;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="menuitem"
                      onClick={handleClick}
                      className={`flex w-full items-center justify-end gap-2 px-3 py-2.5 text-[12px] transition-colors min-h-[44px] touch-manipulation ${
                        item.danger
                          ? "text-red-600 hover:bg-red-50"
                          : "text-[#15314B] hover:bg-[#F1F5F9]"
                      }`}
                    >
                      <span>{item.label}</span>
                      <Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                    </button>
                  );
                })}
              </div>,
              document.body
            )}
        </div>
      </div>
    </article>
  );
}
