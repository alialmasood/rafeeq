"use client";

import { useRef } from "react";
import { motion, useMotionValue, animate } from "framer-motion";
import { Check, Pencil, Archive, Clock, RotateCcw } from "lucide-react";

const SWIPE_COMPLETE_THRESHOLD = 80;
/** أقل مسافة سحب لليسار لفتح لوحة الإجراءات (تعديل/تأجيل/حذف) وإبقاء البطاقة مفتوحة */
const SWIPE_LEFT_OPEN_THRESHOLD = 60;
/** عرض لوحة أزرار اليمين (تعديل، تأجيل، حذف) — البطاقة تثبت عند هذا الإزاحة عند الفتح */
const OPEN_LEFT_OFFSET = -180;
const DRAG_LIMIT_RIGHT = 140;
const SPRING = { type: "spring" as const, stiffness: 320, damping: 28 };

/** لون شريط الحالة الجانبي حسب حالة المهمة */
export type TaskStatusBarStatus = "new" | "in_progress" | "pending" | "completed" | "active" | "postponed" | "archived";

/** أولوية المهمة — لتوهج خفيف حول البطاقة */
export type TaskPriority = "high" | "medium" | "low";

const STATUS_BAR_COLORS: Record<TaskStatusBarStatus, string> = {
  new: "border-s-[#3b82f6]",
  active: "border-s-[#3b82f6]",
  in_progress: "border-s-[#8b5cf6]",
  pending: "border-s-[#f97316]",
  completed: "border-s-[#22c55e]",
  postponed: "border-s-[#f59e0b]",
  archived: "border-s-[#64748b]",
};

/** توهج خفيف حول البطاقة حسب الأولوية (1px فقط، شفافية منخفضة) */
const PRIORITY_GLOW: Record<TaskPriority, string> = {
  high: "shadow-[0_0_0_1px_rgba(255,140,0,0.15),0_1px_3px_rgba(0,0,0,0.04)]",
  medium: "shadow-[0_0_0_1px_rgba(14,74,138,0.12),0_1px_3px_rgba(0,0,0,0.04)]",
  low: "shadow-[0_0_0_1px_rgba(100,116,139,0.1),0_1px_3px_rgba(0,0,0,0.04)]",
};

const DEFAULT_SHADOW = "shadow-[0_1px_3px_rgba(0,0,0,0.04)]";

export interface SwipeableTaskCardCallbacks {
  onComplete: () => void;
  onEdit: () => void;
  onPostpone: () => void;
  /** أرشفة المهمة (لا حذف فعلي) */
  onArchive: () => void;
  /** استعادة المهمة المكتملة/المؤجلة إلى نشطة (اختياري) */
  onRestore?: () => void;
}

export interface SwipeableTaskCardProps extends SwipeableTaskCardCallbacks {
  /** المحتوى الذي يظهر داخل البطاقة (العنوان، التاريخ، الأولوية، إلخ) */
  children: React.ReactNode;
  /** معطّل السحب (مثلاً عندما المهمة مكتملة) */
  disabled?: boolean;
  /** تطبيق نمط المكتمل على البطاقة (opacity أقل، مظهر ثانوي) */
  completedStyle?: boolean;
  /** حالة المهمة — يحدد لون شريط الحالة الجانبي (2px) */
  status?: TaskStatusBarStatus;
  /** أولوية المهمة — توهج خفيف جداً حول البطاقة (اختياري) */
  priority?: TaskPriority;
  /** إخفاء زر أرشفة (عندما المهمة مؤرشفة فعلاً نعرض استعادة فقط) */
  hideArchive?: boolean;
  /** في خانة المكتملة: سحب لليمين = استعادة (بدل إكمال)، ولوحة اليسار تعرض 3 إجراءات فقط */
  restoreOnSwipeRight?: boolean;
  /** تعطيل سلوك السحب بالكامل (مثلاً في لوحة التحكم الرئيسية) */
  disableSwipe?: boolean;
}

/**
 * بطاقة مهمة قابلة للسحب أفقياً.
 * سحب لليمين → إكمال (طبقة خضراء).
 * سحب لليسار → تعديل / تأجيل / أرشفة (أزرار).
 * قابل لإعادة الاستخدام في UpcomingTasks وصفحة المهام الكاملة.
 */
export function SwipeableTaskCard({
  children,
  onComplete,
  onEdit,
  onPostpone,
  onArchive,
  onRestore,
  disabled = false,
  completedStyle = false,
  status = "new",
  priority,
  hideArchive = false,
  restoreOnSwipeRight = false,
  disableSwipe = false,
}: SwipeableTaskCardProps) {
  const statusBarColor = STATUS_BAR_COLORS[status];
  const shadowClass = priority ? PRIORITY_GLOW[priority] : DEFAULT_SHADOW;
  const x = useMotionValue(0);
  const containerRef = useRef<HTMLDivElement>(null);
  /** البطاقة مفتوحة لليسار (كشفت أزرار تعديل/تأجيل/حذف) وتثبت حتى يختار المستخدم أو يسحب لليمين للإغلاق */
  const isLeftOpenRef = useRef(false);

  const closeLeftPanel = () => {
    isLeftOpenRef.current = false;
    animate(x, 0, SPRING);
  };

  const handleDragEnd = () => {
    const currentX = x.get();
    if (isLeftOpenRef.current) {
      // البطاقة مفتوحة: إن سحب المستخدم لليمين بما يكفي نغلقها
      if (currentX > -100) {
        isLeftOpenRef.current = false;
        animate(x, 0, SPRING);
      } else {
        animate(x, OPEN_LEFT_OFFSET, SPRING);
      }
      return;
    }
    // سحب لليمين (موجب) = إكمال أو استعادة (في خانة المكتملة)
    if (currentX > SWIPE_COMPLETE_THRESHOLD) {
      if (restoreOnSwipeRight && onRestore) onRestore();
      else onComplete();
      animate(x, 0, SPRING);
      return;
    }
    // سحب لليسار (سالب) بما يكفي = فتح لوحة الإجراءات والإبقاء مفتوحة
    if (currentX < -SWIPE_LEFT_OPEN_THRESHOLD) {
      isLeftOpenRef.current = true;
      animate(x, OPEN_LEFT_OFFSET, SPRING);
      return;
    }
    animate(x, 0, SPRING);
  };

  return (
    <div ref={containerRef} className="relative overflow-hidden rounded-2xl w-full max-w-full min-w-0">
      {/* طبقة الإجراءات الخلفية — absolute inset-0 rounded-2xl */}
      <div className="absolute inset-0 overflow-hidden rounded-2xl">
        {/* جهة اليسار: إكمال أو استعادة (في خانة المكتملة = سحب لليمين يستعيد المهمة) */}
        <div className="absolute inset-y-0 left-0 flex w-[120px] items-center justify-center rounded-l-2xl border border-emerald-200 bg-emerald-500/12 text-emerald-700">
          <div className="flex flex-col items-center gap-1">
            {restoreOnSwipeRight && onRestore ? (
              <>
                <RotateCcw className="h-6 w-6" strokeWidth={2.5} />
                <span className="text-xs font-semibold">استعادة</span>
              </>
            ) : (
              <>
                <Check className="h-6 w-6" strokeWidth={2.5} />
                <span className="text-xs font-semibold">إكمال</span>
              </>
            )}
          </div>
        </div>
        {/* جهة اليمين: تعديل | تأجيل | أرشفة (استعادة تظهر فقط عندما لا تكون restoreOnSwipeRight) */}
        <div className="absolute inset-y-0 right-0 flex w-[180px] items-center justify-center gap-2 rounded-r-2xl px-3">
          {onRestore && !hideArchive && !restoreOnSwipeRight && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                closeLeftPanel();
                onRestore();
              }}
              className="flex flex-col items-center gap-1 rounded-xl bg-emerald-100 px-3 py-2 text-emerald-700 transition-opacity hover:opacity-90 active:opacity-80"
              aria-label="استعادة المهمة"
            >
              <RotateCcw className="h-4 w-4" />
              <span className="text-[10px] font-medium">استعادة</span>
            </button>
          )}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              closeLeftPanel();
              onEdit();
            }}
            className="flex flex-col items-center gap-1 rounded-xl bg-blue-100 px-3 py-2 text-blue-700 transition-opacity hover:opacity-90 active:opacity-80"
            aria-label="تعديل المهمة"
          >
            <Pencil className="h-4 w-4" />
            <span className="text-[10px] font-medium">تعديل</span>
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              closeLeftPanel();
              onPostpone();
            }}
            className="flex flex-col items-center gap-1 rounded-xl bg-amber-100 px-3 py-2 text-amber-700 transition-opacity hover:opacity-90 active:opacity-80"
            aria-label="تأجيل المهمة"
          >
            <Clock className="h-4 w-4" />
            <span className="text-[10px] font-medium">تأجيل</span>
          </button>
          {hideArchive ? (
            onRestore && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  closeLeftPanel();
                  onRestore();
                }}
                className="flex flex-col items-center gap-1 rounded-xl bg-emerald-100 px-3 py-2 text-emerald-700 transition-opacity hover:opacity-90 active:opacity-80"
                aria-label="استعادة المهمة"
              >
                <RotateCcw className="h-4 w-4" />
                <span className="text-[10px] font-medium">استعادة</span>
              </button>
            )
          ) : (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                closeLeftPanel();
                onArchive();
              }}
              className="flex flex-col items-center gap-1 rounded-xl bg-slate-100 px-3 py-2 text-slate-700 transition-opacity hover:opacity-90 active:opacity-80"
              aria-label="أرشفة المهمة"
            >
              <Archive className="h-4 w-4" />
              <span className="text-[10px] font-medium">أرشفة</span>
            </button>
          )}
        </div>
      </div>

      {/* البطاقة الأمامية — سحب أفقي فقط مع spring */}
      <motion.div
        className={`relative touch-pan-y select-none rounded-2xl border-s-[2px] p-4 min-w-0 max-w-full
          ${completedStyle ? "bg-emerald-50" : "bg-white"}
          ${shadowClass}
          transition-[transform,box-shadow,background-color] duration-200 ease-out
          hover:-translate-y-0.5 hover:shadow-[0_6px_20px_rgba(0,0,0,0.05)]
          active:scale-[0.98] active:shadow-[0_1px_2px_rgba(0,0,0,0.04)]
          ${statusBarColor}
        `}
        style={{ x }}
        drag={disabled || disableSwipe ? false : "x"}
        dragConstraints={{ left: OPEN_LEFT_OFFSET, right: DRAG_LIMIT_RIGHT }}
        dragElastic={0.15}
        onDragEnd={handleDragEnd}
        transition={SPRING}
      >
        {children}
      </motion.div>
    </div>
  );
}
