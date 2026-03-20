"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { Share2, ChevronLeft } from "lucide-react";
import { getCurrentUserId } from "@/lib/auth-client";
import { isTaskOpenForDashboardStats } from "@/lib/dashboard-task-filters";

const SEEN_STORAGE_KEY = "rafeeq-seen-shared-tasks";
const SEEN_EVENT = "rafeeq-shared-task-seen";

function getSeenTaskIds(): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = sessionStorage.getItem(SEEN_STORAGE_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(arr) ? arr : []);
  } catch {
    return new Set();
  }
}

/** تُستدعى من أي مكوّن عند قراءة أو فتح مهمة مشتركة — تُحدّث التخزين وتُرسل الحدث */
export function markSharedTaskAsSeen(taskId: string) {
  const seen = getSeenTaskIds();
  seen.add(taskId);
  try {
    sessionStorage.setItem(SEEN_STORAGE_KEY, JSON.stringify([...seen]));
  } catch {
    /* ignore */
  }
  window.dispatchEvent(new CustomEvent(SEEN_EVENT, { detail: { taskId } }));
}

interface SharedTaskInfo {
  id: string;
  title: string;
  sharedBy?: string | null;
}

export function SharedTasksNotification() {
  const [sharedTasks, setSharedTasks] = useState<SharedTaskInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [seenIds, setSeenIds] = useState<Set<string>>(getSeenTaskIds);

  const fetchShared = useCallback(async () => {
    const uid = getCurrentUserId();
    if (!uid) {
      setSharedTasks([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/tasks", { headers: { "X-User-Id": uid } });
      const data = await res.json();
      if (data?.ok && Array.isArray(data.tasks)) {
        const shared = (data.tasks as { id: string; title: string; sharedWithMe?: boolean; sharedBy?: string | null; status?: string }[])
          .filter((t) => t.sharedWithMe && isTaskOpenForDashboardStats(t.status))
          .map((t) => ({ id: t.id, title: t.title, sharedBy: t.sharedBy }));
        setSharedTasks(shared);
      } else {
        setSharedTasks([]);
      }
    } catch {
      setSharedTasks([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchShared();
  }, [fetchShared]);

  useEffect(() => {
    const onUpdated = () => fetchShared();
    window.addEventListener("rafeeq-tasks-updated", onUpdated);
    return () => window.removeEventListener("rafeeq-tasks-updated", onUpdated);
  }, [fetchShared]);

  useEffect(() => {
    const onSeen = (e: Event) => {
      const { taskId } = (e as CustomEvent<{ taskId: string }>).detail ?? {};
      if (taskId) {
        const seen = getSeenTaskIds();
        seen.add(taskId);
        try {
          sessionStorage.setItem(SEEN_STORAGE_KEY, JSON.stringify([...seen]));
        } catch {
          /* ignore */
        }
        setSeenIds(seen);
      }
    };
    window.addEventListener(SEEN_EVENT, onSeen);
    return () => window.removeEventListener(SEEN_EVENT, onSeen);
  }, []);

  const visibleTasks = sharedTasks.filter((t) => !seenIds.has(t.id));
  if (loading || visibleTasks.length === 0) return null;

  return (
    <div
      className="rounded-2xl border-2 border-[#0E4A8A]/30 bg-gradient-to-br from-[#0E4A8A]/08 to-[#0E4A8A]/04 p-4 shadow-lg"
      dir="rtl"
      role="region"
      aria-label="مهام مشتركة معك"
    >
      <div className="flex items-center gap-3">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#0E4A8A] text-white">
          <Share2 className="h-6 w-6" strokeWidth={2.5} />
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="text-[17px] font-bold text-[#15314B]">
            لديك مهمة مشتركة
          </h3>
          <p className="mt-0.5 text-[14px] text-[#64748B]">
            {visibleTasks.length === 1
              ? `مهمة واحدة وصلتك من ${visibleTasks[0].sharedBy ?? "أحد الأعضاء"}`
              : `${visibleTasks.length} مهام مشاركة معك`}
          </p>
        </div>
      </div>
      <ul className="mt-3 space-y-2">
        {visibleTasks.slice(0, 5).map((t) => (
          <li key={t.id}>
            <Link
              href={`/dashboard/tasks?taskId=${t.id}`}
              onClick={() => markSharedTaskAsSeen(t.id)}
              className="flex items-center justify-between gap-2 rounded-xl bg-white/80 px-3 py-2.5 text-[14px] font-medium text-[#15314B] shadow-sm transition-colors hover:bg-[#0E4A8A]/10"
            >
              <span className="truncate">{t.title}</span>
              <span className="text-[12px] text-[#64748B] shrink-0">
                من {t.sharedBy ?? "—"}
              </span>
              <ChevronLeft className="h-4 w-4 shrink-0 text-[#0E4A8A]" />
            </Link>
          </li>
        ))}
      </ul>
      {visibleTasks.length > 5 && (
        <Link
          href="/dashboard/tasks"
          className="mt-3 block text-center text-[14px] font-medium text-[#0E4A8A] hover:underline"
        >
          عرض كل المهام المشتركة ({visibleTasks.length})
        </Link>
      )}
    </div>
  );
}
