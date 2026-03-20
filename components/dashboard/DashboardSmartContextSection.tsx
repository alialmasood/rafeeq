"use client";

import { useState, useEffect, useCallback } from "react";
import { SmartContextCard, type SmartContextStats } from "@/components/dashboard/SmartContextCard";
import { AddTaskModal, type AddTaskFormData } from "@/components/dashboard/AddTaskModal";
import { getCurrentUserId } from "@/lib/auth-client";
import { isTaskOpenForDashboardStats } from "@/lib/dashboard-task-filters";

/** مهمة من API لبطاقة السياق */
interface TaskForContext {
  timeGroup: string;
  category?: string;
  status: string;
  dueTime?: string | null;
}

/** تحويل وقت "HH:mm" إلى عرض مختصر بالعربية (مثل "11 ص") */
function formatTimeShort(timeStr: string | null | undefined): string {
  if (!timeStr || !/^\d{1,2}:\d{2}$/.test(timeStr)) return "";
  const [h, m] = timeStr.split(":").map(Number);
  if (h === 0) return `12:${String(m).padStart(2, "0")} ص`;
  if (h === 12) return m === 0 ? "12 م" : `12:${String(m).padStart(2, "0")} م`;
  if (h < 12) return m === 0 ? `${h} ص` : `${h}:${String(m).padStart(2, "0")} ص`;
  return m === 0 ? `${h - 12} م` : `${h - 12}:${String(m).padStart(2, "0")} م`;
}

function computeSmartContextStats(tasks: TaskForContext[]): SmartContextStats {
  const open = (t: TaskForContext) => isTaskOpenForDashboardStats(t.status);
  const todayTasks = tasks.filter((t) => t.timeGroup === "today");
  const todayOpen = todayTasks.filter(open);
  const todayTotal = todayOpen.length;
  const completedToday = todayTasks.filter((t) => t.status === "completed").length;

  const todayMeetings = todayOpen.filter(
    (t) => t.category === "اجتماعات" || t.category === "اجتماع"
  );
  const sortedByTime = [...todayMeetings].sort((a, b) => {
    const timeA = (a.dueTime || "24:00").replace(":", "");
    const timeB = (b.dueTime || "24:00").replace(":", "");
    return parseInt(timeA, 10) - parseInt(timeB, 10);
  });
  const firstMeeting = sortedByTime[0];
  const firstMeetingTime = firstMeeting
    ? formatTimeShort(firstMeeting.dueTime)
    : null;

  return {
    todayTotal,
    completedToday,
    firstMeetingTime,
  };
}

export function DashboardSmartContextSection() {
  const [stats, setStats] = useState<SmartContextStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [addTaskOpen, setAddTaskOpen] = useState(false);

  const fetchStats = () => {
    setLoading(true);
    const uid = getCurrentUserId();
    fetch("/api/tasks", { headers: uid ? { "X-User-Id": uid } : {} })
      .then((res) => res.json())
      .then((data) => {
        if (data?.ok && Array.isArray(data.tasks)) {
          setStats(computeSmartContextStats(data.tasks as TaskForContext[]));
        } else {
          setStats(computeSmartContextStats([]));
        }
      })
      .catch(() => setStats(computeSmartContextStats([])))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchStats();
  }, []);

  useEffect(() => {
    const onUpdated = () => fetchStats();
    window.addEventListener("rafeeq-tasks-updated", onUpdated);
    return () => window.removeEventListener("rafeeq-tasks-updated", onUpdated);
  }, []);

  const handleSaveTask = useCallback(
    async (form: AddTaskFormData) => {
      const uid = getCurrentUserId();
      const res = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(uid ? { "X-User-Id": uid } : {}) },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (data?.ok) {
        setAddTaskOpen(false);
        fetchStats();
        if (typeof window !== "undefined") {
          window.dispatchEvent(new CustomEvent("rafeeq-tasks-updated"));
        }
      }
    },
    []
  );

  return (
    <>
      <SmartContextCard
        stats={stats ?? undefined}
        loading={loading}
        onAddTask={() => setAddTaskOpen(true)}
      />
      <AddTaskModal
        open={addTaskOpen}
        onClose={() => setAddTaskOpen(false)}
        onSave={handleSaveTask}
      />
    </>
  );
}
