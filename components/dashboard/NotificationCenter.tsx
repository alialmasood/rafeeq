"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import {
  Bell,
  CheckCheck,
  CalendarClock,
  MessageSquare,
  ListTodo,
  Share2,
  Pencil,
  CheckCircle,
  Megaphone,
  Trash2,
  ChevronDown,
} from "lucide-react";
import { getCurrentUserId } from "@/lib/auth-client";
import { markSharedTaskAsSeen } from "@/components/dashboard/SharedTasksNotification";

const TABS = [
  { id: "all", label: "الكل", icon: Bell },
  { id: "unread", label: "غير المقروءة", icon: Bell },
  { id: "tasks", label: "المهام", icon: ListTodo },
  { id: "messages", label: "الرسائل", icon: MessageSquare },
] as const;

type TabId = (typeof TABS)[number]["id"];

export type NotificationItem = {
  id: string;
  actorId: string | null;
  actorName: string | null;
  type: string;
  title: string;
  body: string | null;
  entityType: string;
  entityId: string | null;
  isRead: boolean;
  readAt: string | null;
  createdAt: string;
  sentAt: string | null;
};

const TASK_TYPES = [
  "task_reminder",
  "task_due",
  "task_assigned",
  "task_shared",
  "task_updated",
  "task_postponed",
  "task_completed",
];

function getIconForType(type: string) {
  switch (type) {
    case "task_reminder":
    case "task_due":
      return CalendarClock;
    case "task_assigned":
    case "task_shared":
      return Share2;
    case "task_updated":
    case "task_postponed":
      return Pencil;
    case "task_completed":
      return CheckCircle;
    case "task_message":
      return MessageSquare;
    default:
      return Megaphone;
  }
}

function formatTime(iso: string | null): string {
  if (!iso) return "";
  try {
    const d = new Date(iso);
    const now = new Date();
    const diffMs = now.getTime() - d.getTime();
    const diffM = Math.floor(diffMs / 60000);
    const diffH = Math.floor(diffMs / 3600000);
    const diffD = Math.floor(diffMs / 86400000);
    if (diffM < 1) return "الآن";
    if (diffM < 60) return `منذ ${diffM} د`;
    if (diffH < 24) return `منذ ${diffH} س`;
    if (diffD < 7) return `منذ ${diffD} يوم`;
    return d.toLocaleDateString("ar-SA", { day: "numeric", month: "short" });
  } catch {
    return "";
  }
}

const EVENTS_UPDATED = "rafeeq-tasks-updated";

export function NotificationCenter() {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<TabId>("all");
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [position, setPosition] = useState({ top: 0, right: 0 });
  const [userId, setUserId] = useState<string | null>(null);
  const [clearMenuOpen, setClearMenuOpen] = useState(false);
  const [clearMenuPosition, setClearMenuPosition] = useState({ top: 0, right: 0 });
  const buttonRef = useRef<HTMLButtonElement>(null);
  const clearButtonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const openRef = useRef(open);
  const tabRef = useRef(tab);
  openRef.current = open;
  tabRef.current = tab;
  const router = useRouter();

  useEffect(() => {
    setUserId(getCurrentUserId());
  }, []);

  const fetchUnreadCount = useCallback(async () => {
    if (!userId) return;
    try {
      const res = await fetch("/api/notifications/unread-count", {
        headers: { "X-User-Id": userId },
      });
      const data = await res.json();
      if (data.ok && typeof data.unreadCount === "number") setUnreadCount(data.unreadCount);
    } catch {
      /* ignore */
    }
  }, [userId]);

  const fetchList = useCallback(
    async (tabId: TabId) => {
      if (!userId) return;
      setLoading(true);
      try {
        const res = await fetch(`/api/notifications?tab=${tabId}&limit=50`, {
          headers: { "X-User-Id": userId },
        });
        const data = await res.json();
        if (data.ok && Array.isArray(data.notifications)) {
          setNotifications(data.notifications);
          if (typeof data.unreadCount === "number") setUnreadCount(data.unreadCount);
        }
      } catch {
        setNotifications([]);
      } finally {
        setLoading(false);
      }
    },
    [userId]
  );

  useEffect(() => {
    fetchUnreadCount();
    const onUpdated = () => {
      fetchUnreadCount();
      // تحديث قائمة الإشعارات فوراً إن كانت مفتوحة
      if (openRef.current && userId) fetchList(tabRef.current);
    };
    window.addEventListener(EVENTS_UPDATED, onUpdated);
    return () => window.removeEventListener(EVENTS_UPDATED, onUpdated);
  }, [fetchUnreadCount, fetchList, userId]);

  useEffect(() => {
    if (open && userId) fetchList(tab);
  }, [open, tab, userId, fetchList]);

  const togglePanel = useCallback(
    (e: React.MouseEvent<HTMLButtonElement>) => {
      if (!userId) return;
      if (open) {
        setOpen(false);
        return;
      }
      const rect = (e.currentTarget as HTMLButtonElement).getBoundingClientRect();
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const panelMaxH = Math.min(0.8 * vh, vh - 24);
      const top = Math.min(rect.bottom + 8, vh - panelMaxH - 12);
      const topClamped = Math.max(12, top);
      setPosition({ top: topClamped, right: 12 });
      setOpen(true);
    },
    [open, userId]
  );

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      const target = e.target as Node;
      if (buttonRef.current?.contains(target) || panelRef.current?.contains(target)) return;
      setOpen(false);
    }
    if (open) {
      document.addEventListener("mousedown", handleClickOutside);
      return () => document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [open]);

  const markAsRead = useCallback(
    async (id: string) => {
      if (!userId) return;
      try {
        await fetch(`/api/notifications/${id}/read`, {
          method: "PATCH",
          headers: { "X-User-Id": userId },
        });
        setNotifications((prev) =>
          prev.map((n) => (n.id === id ? { ...n, isRead: true, readAt: new Date().toISOString() } : n))
        );
        setUnreadCount((c) => Math.max(0, c - 1));
      } catch {
        /* ignore */
      }
    },
    [userId]
  );

  const markAllAsRead = useCallback(async () => {
    if (!userId) return;
    notifications.forEach((n) => {
      if (n.type === "task_shared" && n.entityId) markSharedTaskAsSeen(n.entityId);
    });
    try {
      await fetch("/api/notifications", {
        method: "POST",
        headers: { "X-User-Id": userId },
      });
      setNotifications((prev) =>
        prev.map((n) => ({ ...n, isRead: true, readAt: new Date().toISOString() }))
      );
      setUnreadCount(0);
    } catch {
      /* ignore */
    }
  }, [userId, notifications]);

  const goToTask = useCallback(
    (n: NotificationItem) => {
      if (n.entityType === "task" && n.entityId) {
        markSharedTaskAsSeen(n.entityId);
        markAsRead(n.id);
        setOpen(false);
        router.push(`/dashboard/tasks?taskId=${n.entityId}`);
      }
    },
    [markAsRead, router]
  );

  const deleteOne = useCallback(
    async (id: string, e: React.MouseEvent) => {
      e.stopPropagation();
      if (!userId) return;
      try {
        await fetch(`/api/notifications/${id}`, { method: "DELETE", headers: { "X-User-Id": userId } });
        setNotifications((prev) => prev.filter((n) => n.id !== id));
        const wasUnread = notifications.find((n) => n.id === id)?.isRead === false;
        if (wasUnread) setUnreadCount((c) => Math.max(0, c - 1));
      } catch {
        /* ignore */
      }
    },
    [userId, notifications]
  );

  const deleteReadOnly = useCallback(async () => {
    if (!userId) return;
    setClearMenuOpen(false);
    try {
      await fetch("/api/notifications?readOnly=true", { method: "DELETE", headers: { "X-User-Id": userId } });
      setNotifications((prev) => prev.filter((n) => !n.isRead));
    } catch {
      /* ignore */
    }
  }, [userId]);

  const deleteAll = useCallback(async () => {
    if (!userId) return;
    setClearMenuOpen(false);
    try {
      await fetch("/api/notifications", { method: "DELETE", headers: { "X-User-Id": userId } });
      setNotifications([]);
      setUnreadCount(0);
    } catch {
      /* ignore */
    }
  }, [userId]);

  const panel = open && userId && typeof document !== "undefined" && createPortal(
    <div
      ref={panelRef}
      role="dialog"
      aria-label="مركز الإشعارات"
      className="fixed rounded-xl bg-white shadow-[0_12px_40px_rgba(0,0,0,0.12)] border border-[#E7ECF3] z-[9999] flex flex-col overflow-hidden"
      dir="rtl"
      style={{
        top: position.top,
        right: position.right,
        width: "min(360px, calc(100vw - 24px))",
        maxHeight: "min(80vh, calc(100dvh - 24px))",
      }}
    >
      <div className="flex items-center justify-between px-4 py-3 border-b border-[#E7ECF3] bg-[#F8FAFC] gap-2">
        <span className="font-bold text-[15px] text-[var(--text-primary)]">الإشعارات</span>
        <div className="flex items-center gap-1">
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={markAllAsRead}
              className="flex items-center gap-1.5 text-[13px] text-[#0E4A8A] hover:underline"
            >
              <CheckCheck className="h-4 w-4" />
              تعليم الكل كمقروء
            </button>
          )}
          {notifications.length > 0 && (
            <div className="relative">
              <button
                ref={clearButtonRef}
                type="button"
                onClick={() => {
                  if (!clearMenuOpen && clearButtonRef.current) {
                    const rect = clearButtonRef.current.getBoundingClientRect();
                    const vw = window.innerWidth;
                    const vh = window.innerHeight;
                    const menuH = 88;
                    const openDown = rect.bottom + menuH + 8 <= vh;
                    setClearMenuPosition({
                      top: openDown ? rect.bottom + 4 : rect.top - menuH - 4,
                      right: vw - rect.right,
                    });
                  }
                  setClearMenuOpen((o) => !o);
                }}
                className="flex items-center gap-1 p-1.5 rounded-lg text-[#64748B] hover:bg-[#E2E8F0] hover:text-[#475569] transition-colors"
                aria-label="تنظيف القائمة"
              >
                <Trash2 className="h-4 w-4" />
                <span className="text-[13px]">تنظيف</span>
                <ChevronDown className={`h-3.5 w-3 transition-transform ${clearMenuOpen ? "rotate-180" : ""}`} />
              </button>
              {clearMenuOpen &&
                typeof document !== "undefined" &&
                createPortal(
                  <>
                    <div
                      className="fixed inset-0 z-[10000]"
                      aria-hidden
                      onClick={() => setClearMenuOpen(false)}
                    />
                    <div
                      role="menu"
                      className="fixed py-1 min-w-[160px] rounded-lg bg-white border border-[#E2E8F0] shadow-lg z-[10001]"
                      dir="rtl"
                      style={{
                        top: clearMenuPosition.top,
                        right: clearMenuPosition.right,
                        left: "auto",
                      }}
                    >
                      <button
                        type="button"
                        role="menuitem"
                        onClick={deleteReadOnly}
                        className="flex items-center gap-2 w-full px-3 py-2 text-[13px] text-right text-[var(--text-primary)] hover:bg-[#F1F5F9]"
                      >
                        <Trash2 className="h-4 w-4 text-[#64748B]" />
                        حذف المقروءة
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={deleteAll}
                        className="flex items-center gap-2 w-full px-3 py-2 text-[13px] text-right text-[#B91C1C] hover:bg-[#FEF2F2]"
                      >
                        <Trash2 className="h-4 w-4" />
                        حذف الكل
                      </button>
                    </div>
                  </>,
                  document.body
                )}
            </div>
          )}
        </div>
      </div>
      <div className="flex border-b border-[#E2E8F0] overflow-x-auto shrink-0">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`flex items-center gap-1.5 px-3 py-2.5 text-[13px] font-medium whitespace-nowrap border-b-2 transition-colors ${
              tab === t.id
                ? "border-[#0E4A8A] text-[#0E4A8A]"
                : "border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div className="flex-1 overflow-y-auto min-h-[200px]">
        {loading ? (
          <div className="flex items-center justify-center py-12 text-[var(--text-secondary)] text-sm">
            جاري التحميل...
          </div>
        ) : notifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 px-4 text-center text-[var(--text-secondary)] text-sm">
            لا توجد إشعارات
          </div>
        ) : (
          <ul className="divide-y divide-[#E2E8F0]">
            {notifications.map((n) => {
              const Icon = getIconForType(n.type);
              const isMessage = n.type === "task_message";
              return (
                <li key={n.id}>
                  <div
                    className={`flex gap-2 items-stretch text-right transition-colors hover:bg-[#F1F5F9] ${
                      !n.isRead ? "bg-[#EFF6FF]/50" : ""
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => goToTask(n)}
                      className="flex-1 min-w-0 px-4 py-3 flex gap-3 items-start transition-colors"
                    >
                      <div
                        className={`shrink-0 w-9 h-9 rounded-full flex items-center justify-center ${
                          isMessage ? "bg-[#E0F2FE]" : "bg-[#E8F5E9]"
                        }`}
                      >
                        <Icon className="h-4 w-4 text-[#0E4A8A]" strokeWidth={2} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className={`font-medium text-[14px] ${!n.isRead ? "text-[var(--text-primary)]" : "text-[var(--text-secondary)]"}`}>
                          {n.title}
                        </p>
                        {n.body && (
                          <p className="text-[13px] text-[var(--text-secondary)] truncate mt-0.5">
                            {n.body}
                          </p>
                        )}
                        <p className="text-[12px] text-[#94A3B8] mt-1">
                          {formatTime(n.sentAt ?? n.createdAt)}
                        </p>
                      </div>
                      {!n.isRead && (
                        <span className="shrink-0 w-2 h-2 rounded-full bg-[#0E4A8A] mt-2" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={(e) => deleteOne(n.id, e)}
                      className="shrink-0 p-2 text-[#94A3B8] hover:text-[#B91C1C] hover:bg-[#FEF2F2]/50 rounded-lg transition-colors"
                      aria-label="حذف الإشعار"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>,
    document.body
  );

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-label="الإشعارات"
        aria-expanded={open}
        onClick={togglePanel}
        className="relative inline-flex items-center justify-center rounded-full p-2 text-[#15314B] transition-all duration-200 ease-out hover:bg-[#EAF7FD] hover:text-[#0E4A8A] active:scale-95"
      >
        <Bell className="h-5 w-5 shrink-0" strokeWidth={1.75} />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -left-0.5 min-w-[18px] h-[18px] rounded-full bg-[#DC2626] text-white text-[11px] font-bold flex items-center justify-center px-1">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>
      {panel}
    </>
  );
}
