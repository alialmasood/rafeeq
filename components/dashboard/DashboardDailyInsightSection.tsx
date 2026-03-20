"use client";

import { useState, useEffect } from "react";
import { DailyInsightCard, type DailyInsightStats } from "@/components/dashboard/DailyInsightCard";
import { getCurrentUserId } from "@/lib/auth-client";
import { isTaskOpenForDashboardStats } from "@/lib/dashboard-task-filters";

/** مهمة من API لملخص اليوم */
interface TaskForInsight {
  id: string;
  timeGroup: string;
  status: string;
  dueTime?: string | null;
}

function computeDailyInsightStats(tasks: TaskForInsight[]): DailyInsightStats {
  const todayTasks = tasks.filter((t) => t.timeGroup === "today");
  const todayOpen = todayTasks.filter((t) => isTaskOpenForDashboardStats(t.status));
  const todayTotal = todayOpen.length;
  const completedToday = todayTasks.filter((t) => t.status === "completed").length;

  const withTime = todayOpen
    .filter((t) => t.dueTime && /^\d{1,2}:\d{2}$/.test(t.dueTime))
    .sort((a, b) => {
      const timeA = (a.dueTime || "99:00").replace(":", "");
      const timeB = (b.dueTime || "99:00").replace(":", "");
      return parseInt(timeA, 10) - parseInt(timeB, 10);
    });
  const firstTaskTime = withTime[0]?.dueTime ?? null;

  return {
    todayTotal,
    completedToday,
    firstTaskTime,
  };
}

export function DashboardDailyInsightSection() {
  const [stats, setStats] = useState<DailyInsightStats | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchStats = () => {
    setLoading(true);
    const uid = getCurrentUserId();
    fetch("/api/tasks", { headers: uid ? { "X-User-Id": uid } : {} })
      .then((res) => res.json())
      .then((data) => {
        if (data?.ok && Array.isArray(data.tasks)) {
          setStats(computeDailyInsightStats(data.tasks as TaskForInsight[]));
        } else {
          setStats(computeDailyInsightStats([]));
        }
      })
      .catch(() => setStats(computeDailyInsightStats([])))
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

  return <DailyInsightCard stats={stats ?? undefined} loading={loading} />;
}
