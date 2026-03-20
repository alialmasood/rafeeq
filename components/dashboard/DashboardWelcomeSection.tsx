"use client";

import { useState, useEffect, useCallback } from "react";
import { WelcomeCard, type WelcomeCardStats } from "@/components/dashboard/WelcomeCard";
import { AddTaskModal, type AddTaskFormData } from "@/components/dashboard/AddTaskModal";
import { getCurrentUserId } from "@/lib/auth-client";
import { isTaskOpenForDashboardStats } from "@/lib/dashboard-task-filters";

const TASKS_UPDATED_EVENT = "rafeeq-tasks-updated";

/** شكل المهمة من API لبطاقة الترحيب */
interface TaskForWelcome {
  timeGroup: string;
  category?: string;
  status: string;
  hasReminder?: boolean;
}

function computeWelcomeStats(tasks: TaskForWelcome[]): WelcomeCardStats {
  const open = (t: TaskForWelcome) => isTaskOpenForDashboardStats(t.status);
  const todayOpen = tasks.filter((t) => t.timeGroup === "today" && open(t));
  const todayTasks = todayOpen.length;
  const meetingsToday = todayOpen.filter(
    (t) => t.category === "اجتماعات" || t.category === "اجتماع"
  ).length;
  const remindersCount = tasks.filter((t) => open(t) && t.hasReminder === true).length;
  const completedToday = tasks.filter(
    (t) => t.timeGroup === "today" && t.status === "completed"
  ).length;

  return {
    todayTasks,
    meetingsToday,
    remindersCount,
    completedToday,
  };
}

export function DashboardWelcomeSection() {
  const [stats, setStats] = useState<WelcomeCardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [addTaskOpen, setAddTaskOpen] = useState(false);

  const fetchStats = useCallback((opts?: { silent?: boolean }) => {
    const silent = opts?.silent === true;
    if (!silent) setLoading(true);
    const uid = getCurrentUserId();
    fetch("/api/tasks", { headers: uid ? { "X-User-Id": uid } : {} })
      .then((res) => res.json())
      .then((data) => {
        if (data?.ok && Array.isArray(data.tasks)) {
          setStats(computeWelcomeStats(data.tasks as TaskForWelcome[]));
        } else {
          setStats(computeWelcomeStats([]));
        }
      })
      .catch(() => setStats(computeWelcomeStats([])))
      .finally(() => {
        if (!silent) setLoading(false);
      });
  }, []);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  useEffect(() => {
    const onTasksUpdated = () => fetchStats({ silent: true });
    window.addEventListener(TASKS_UPDATED_EVENT, onTasksUpdated);
    return () => window.removeEventListener(TASKS_UPDATED_EVENT, onTasksUpdated);
  }, [fetchStats]);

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
        window.dispatchEvent(new CustomEvent(TASKS_UPDATED_EVENT));
      }
    },
    [fetchStats]
  );

  return (
    <>
      <WelcomeCard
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
