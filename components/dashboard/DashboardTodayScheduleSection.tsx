"use client";

import { useState, useEffect } from "react";
import { TodaySchedule, type ScheduleItem } from "@/components/dashboard/TodaySchedule";
import { getCurrentUserId } from "@/lib/auth-client";
import { isTaskOpenForDashboardStats } from "@/lib/dashboard-task-filters";

/** مهمة من API لجدول اليوم */
interface TaskForSchedule {
  id: string;
  timeGroup: string;
  status?: string;
  dueTime?: string | null;
  title: string;
}

function toScheduleItems(tasks: TaskForSchedule[]): ScheduleItem[] {
  const todayTasks = tasks.filter(
    (t) => t.timeGroup === "today" && isTaskOpenForDashboardStats(t.status)
  );
  const sorted = [...todayTasks].sort((a, b) => {
    const timeA = (a.dueTime || "99:00").replace(":", "");
    const timeB = (b.dueTime || "99:00").replace(":", "");
    return parseInt(timeA, 10) - parseInt(timeB, 10);
  });
  return sorted.map((t) => ({
    id: t.id,
    time: t.dueTime || "",
    label: t.title || "بدون عنوان",
  }));
}

export function DashboardTodayScheduleSection() {
  const [items, setItems] = useState<ScheduleItem[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchItems = () => {
    setLoading(true);
    const uid = getCurrentUserId();
    fetch("/api/tasks", { headers: uid ? { "X-User-Id": uid } : {} })
      .then((res) => res.json())
      .then((data) => {
        if (data?.ok && Array.isArray(data.tasks)) {
          setItems(toScheduleItems(data.tasks as TaskForSchedule[]));
        } else {
          setItems([]);
        }
      })
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchItems();
  }, []);

  useEffect(() => {
    const onUpdated = () => fetchItems();
    window.addEventListener("rafeeq-tasks-updated", onUpdated);
    return () => window.removeEventListener("rafeeq-tasks-updated", onUpdated);
  }, []);

  return <TodaySchedule items={items} loading={loading} />;
}
