"use client";

import { useCallback } from "react";
import Link from "next/link";
import {
  X,
  Calendar,
  Clock,
  FileText,
  Edit3,
  Share2,
  CheckCircle,
  Archive,
} from "lucide-react";
import type { CalendarEvent } from "@/lib/calendar-utils";
import { formatTimeShort } from "@/lib/calendar-utils";

const TYPE_LABELS: Record<string, string> = {
  task: "مهمة",
  meeting: "اجتماع",
  appointment: "موعد",
  followup: "متابعة",
  shared: "مهمة مشتركة",
};

interface TaskDetailsDrawerProps {
  event: CalendarEvent | null;
  onClose: () => void;
  onEdit?: (event: CalendarEvent) => void;
}

export function TaskDetailsDrawer({ event, onClose, onEdit }: TaskDetailsDrawerProps) {
  const handleBackdrop = useCallback(
    (e: React.MouseEvent) => {
      if (e.target === e.currentTarget) onClose();
    },
    [onClose]
  );

  if (!event) return null;

  const durationMin = Math.round((event.end.getTime() - event.start.getTime()) / (60 * 1000));
  const dateStr = event.start.toLocaleDateString("ar-SA", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <div
      className="fixed inset-0 z-[9999] flex justify-end bg-[#0F172A]/25 backdrop-blur-[2px]"
      onClick={handleBackdrop}
      role="dialog"
      aria-modal="true"
      aria-label="تفاصيل المهمة"
      dir="rtl"
    >
      <div
        className="w-full max-w-md bg-white shadow-[0_0_40px_rgba(0,0,0,0.08)] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 bg-white/95 backdrop-blur border-b border-[#F1F5F9] px-5 py-4 flex items-center justify-between">
          <h2 className="text-[17px] font-bold text-[#0F172A]">تفاصيل المهمة</h2>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0F172A] transition-colors"
            aria-label="إغلاق"
          >
            <X className="h-5 w-5" strokeWidth={1.75} />
          </button>
        </div>
        <div className="p-5 space-y-6">
          <div>
            <h3 className="text-[22px] font-bold text-[#0F172A] leading-snug tracking-tight">
              {event.title}
            </h3>
            <div className="flex flex-wrap gap-2 mt-3">
              <span className="inline-flex items-center px-3 py-1 rounded-lg text-[12px] font-medium bg-[#F0F9FF] text-[#0E4A8A]">
                {TYPE_LABELS[event.type] ?? event.type}
              </span>
              {event.isShared && (
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-lg text-[12px] font-medium bg-[#ECFDF5] text-[#065F46]">
                  <Share2 className="h-3.5 w-3" strokeWidth={2} />
                  مشتركة
                </span>
              )}
              {event.priority === "high" && (
                <span className="inline-flex items-center px-3 py-1 rounded-lg text-[12px] font-medium bg-[#FFFBEB] text-[#92400E]">
                  أولوية عالية
                </span>
              )}
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-[#F8FAFC] border border-[#F1F5F9]">
              <Calendar className="h-4 w-4 text-[#64748B]" strokeWidth={1.75} />
              <span className="text-[13px] text-[#475569]">{dateStr}</span>
            </div>
            <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-[#F8FAFC] border border-[#F1F5F9]">
              <Clock className="h-4 w-4 text-[#64748B]" strokeWidth={1.75} />
              <span className="text-[13px] text-[#475569]">
                {formatTimeShort(event.start)} – {formatTimeShort(event.end)} · {durationMin} د
              </span>
            </div>
          </div>

          {event.description && (
            <div className="pt-2 border-t border-[#F1F5F9]">
              <div className="flex items-center gap-2 text-[#64748B] mb-2">
                <FileText className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                <span className="text-[12px] font-medium">الوصف</span>
              </div>
              <p className="text-[14px] text-[#475569] leading-relaxed pr-6">{event.description}</p>
            </div>
          )}

          <div className="pt-4 border-t border-[#F1F5F9] space-y-3">
            <Link
              href={`/dashboard/tasks?taskId=${event.entityId ?? event.id}`}
              className="flex items-center justify-center gap-2 w-full py-3 rounded-xl bg-[#0E4A8A] text-white text-[14px] font-medium hover:bg-[#0c3d73] transition-colors shadow-[0_1px_2px_rgba(14,74,138,0.2)]"
            >
              فتح التفاصيل
            </Link>
            <div className="flex gap-2">
              {onEdit && (
                <button
                  type="button"
                  onClick={() => onEdit(event)}
                  className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 rounded-xl border border-[#F1F5F9] bg-white text-[#475569] text-[13px] font-medium hover:bg-[#F8FAFC] transition-colors"
                >
                  <Edit3 className="h-4 w-4" strokeWidth={1.75} />
                  تعديل
                </button>
              )}
              <Link
                href={`/dashboard/tasks?taskId=${event.entityId ?? event.id}`}
                className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 rounded-xl border border-[#F1F5F9] bg-white text-[#475569] text-[13px] font-medium hover:bg-[#F8FAFC] transition-colors"
              >
                <CheckCircle className="h-4 w-4" strokeWidth={1.75} />
                إكمال
              </Link>
              <Link
                href={`/dashboard/tasks?taskId=${event.entityId ?? event.id}`}
                className="inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-[#64748B] text-[13px] hover:bg-[#FEF2F2] hover:text-[#B91C1C] transition-colors"
              >
                <Archive className="h-4 w-4" strokeWidth={1.75} />
                أرشفة
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
