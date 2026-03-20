"use client";

import { useState, useEffect } from "react";
import { StatsOverview, type StatItem } from "@/components/dashboard/StatsOverview";
import { getCurrentUserId } from "@/lib/auth-client";
import { isTaskOpenForDashboardStats } from "@/lib/dashboard-task-filters";

/** شكل المهمة من API للإحصائيات */
interface TaskForStats {
  id: string;
  timeGroup: string;
  category?: string;
  status: string;
  notes?: string | null;
}

function computeStats(tasks: TaskForStats[]): StatItem[] {
  const open = (t: TaskForStats) => isTaskOpenForDashboardStats(t.status);
  const todayCount = tasks.filter((t) => t.timeGroup === "today" && open(t)).length;
  const meetingsToday = tasks.filter(
    (t) =>
      t.timeGroup === "today" &&
      open(t) &&
      (t.category === "اجتماعات" || t.category === "اجتماع")
  ).length;
  const withNotes = tasks.filter(
    (t) => open(t) && t.notes != null && String(t.notes).trim() !== ""
  ).length;
  const completed = tasks.filter((t) => t.status === "completed").length;

  return [
    { label: "مهام اليوم", value: todayCount, hint: "مهام في قائمة اليوم" },
    { label: "الاجتماعات", value: meetingsToday, hint: "اجتماعات مجدولة اليوم" },
    { label: "الملاحظات", value: withNotes, hint: "مهام لها ملاحظات" },
    { label: "المكتمل", value: completed, hint: "مهام مكتملة" },
  ];
}

export function DashboardStatsSection() {
  const [stats, setStats] = useState<StatItem[] | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchStats = () => {
    setLoading(true);
    const uid = getCurrentUserId();
    fetch("/api/tasks", { headers: uid ? { "X-User-Id": uid } : {} })
      .then((res) => res.json())
      .then((data) => {
        if (data?.ok && Array.isArray(data.tasks)) {
          setStats(computeStats(data.tasks as TaskForStats[]));
        } else {
          setStats(computeStats([]));
        }
      })
      .catch(() => setStats(computeStats([])))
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

  return <StatsOverview stats={stats ?? undefined} loading={loading} />;
}
