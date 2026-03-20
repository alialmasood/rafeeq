"use client";

import { useState, useEffect, useCallback } from "react";
import { MessageSquare, Send, Loader2 } from "lucide-react";
import { getCurrentUserId } from "@/lib/auth-client";

export interface TaskUpdateItem {
  id: string;
  userId: string;
  userName: string;
  content: string;
  createdAt: string;
}

interface TaskUpdatesSectionProps {
  taskId: string;
  className?: string;
}

function formatRelativeTime(iso: string): string {
  try {
    const date = new Date(iso);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);
    if (diffMins < 1) return "الآن";
    if (diffMins < 60) return `منذ ${diffMins} دقيقة`;
    if (diffHours < 24) return `منذ ${diffHours} ساعة`;
    if (diffDays < 7) return `منذ ${diffDays} يوم`;
    return date.toLocaleDateString("ar-SA");
  } catch {
    return iso;
  }
}

export function TaskUpdatesSection({ taskId, className = "" }: TaskUpdatesSectionProps) {
  const [updates, setUpdates] = useState<TaskUpdateItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [newContent, setNewContent] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const userId = getCurrentUserId();

  const fetchUpdates = useCallback(async () => {
    try {
      const res = await fetch(`/api/tasks/${taskId}/updates`);
      const data = await res.json();
      if (data?.ok && Array.isArray(data.updates)) {
        setUpdates(data.updates);
      }
    } catch {
      setUpdates([]);
    } finally {
      setLoading(false);
    }
  }, [taskId]);

  useEffect(() => {
    fetchUpdates();
  }, [fetchUpdates]);

  useEffect(() => {
    function onVisible() {
      if (document.visibilityState === "visible") fetchUpdates();
    }
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [fetchUpdates]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newContent.trim() || !userId || submitting) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/tasks/${taskId}/updates`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-User-Id": userId },
        body: JSON.stringify({ content: newContent.trim() }),
      });
      const data = await res.json();
      if (data?.ok && data.update) {
        setUpdates((prev) => [...prev, data.update]);
        setNewContent("");
        if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("rafeeq-tasks-updated"));
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className={`pb-5 mb-5 border-b border-black/[0.05] ${className}`} dir="rtl">
      <h3 className="text-xs font-semibold text-[#6C7A89] uppercase tracking-wide mb-2 flex items-center gap-1.5">
        <MessageSquare className="h-3.5 w-3.5" />
        أين وصلت المهمة — متابعة التقدّم
      </h3>

      {loading ? (
        <div className="flex items-center gap-2 py-4 text-[#64748B]">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span className="text-[13px]">جاري تحميل التحديثات...</span>
        </div>
      ) : (
        <>
          {updates.length === 0 ? (
            <p className="text-[13px] text-[#94A3B8] italic py-2">لا توجد تحديثات بعد. أضف أول تحديث عن تقدّم المهمة.</p>
          ) : (
            <ul className="space-y-3 mb-4">
              {updates.map((u) => (
                <li
                  key={u.id}
                  className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3"
                >
                  <p className="text-[13px] text-[#15314B] whitespace-pre-wrap break-words">
                    {u.content}
                  </p>
                  <p className="mt-2 text-[11px] text-[#64748B]">
                    {u.userName} — {formatRelativeTime(u.createdAt)}
                  </p>
                </li>
              ))}
            </ul>
          )}

          {userId && (
            <form onSubmit={handleSubmit} className="space-y-2">
              <textarea
                value={newContent}
                onChange={(e) => setNewContent(e.target.value)}
                placeholder="اكتب ماذا تم إنجازه أو أين وصلت المهمة..."
                rows={3}
                className="w-full rounded-xl border border-[#E2E8F0] bg-white px-3 py-2.5 text-[13px] text-[#15314B] placeholder:text-[#94A3B8] focus:border-[#0E4A8A] focus:outline-none focus:ring-1 focus:ring-[#0E4A8A] resize-none"
                disabled={submitting}
              />
              <button
                type="submit"
                disabled={!newContent.trim() || submitting}
                className="flex items-center justify-center gap-2 rounded-xl bg-[#0E4A8A] px-4 py-2.5 text-[13px] font-medium text-white transition-opacity disabled:opacity-50"
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                إضافة تحديث
              </button>
            </form>
          )}
        </>
      )}
    </section>
  );
}
