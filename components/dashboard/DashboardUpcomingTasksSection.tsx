"use client";

import { useState, useEffect, useCallback } from "react";
import { UpcomingTasks } from "@/components/dashboard/UpcomingTasks";
import { AddTaskModal, type AddTaskFormData } from "@/components/dashboard/AddTaskModal";
import { getCurrentUserId } from "@/lib/auth-client";

/** شكل المهمة من API — نستخدم منه ما يعرض في المكوّن وما يلزم لـ PATCH (إكمال) */
interface TaskFromApi {
  id: string;
  title: string;
  date: string;
  description: string;
  priority: "high" | "medium" | "low";
  status?: string;
  dueDate?: string | null;
  dueTime?: string | null;
  postponedUntil?: string | null;
  notes?: string | null;
  category?: string | null;
  sharedWithMe?: boolean;
}

const MAX_UPCOMING_ON_DASHBOARD = 10;

export function DashboardUpcomingTasksSection() {
  const [tasks, setTasks] = useState<TaskFromApi[]>([]);
  const [loading, setLoading] = useState(true);
  const [addTaskOpen, setAddTaskOpen] = useState(false);

  const fetchTasks = () => {
    setLoading(true);
    const uid = getCurrentUserId();
    fetch("/api/tasks", { headers: uid ? { "X-User-Id": uid } : {} })
      .then((res) => res.json())
      .then((data) => {
        if (data?.ok && Array.isArray(data.tasks)) {
          const openTasks = (data.tasks as TaskFromApi[])
            .filter((t) => t.status === "active" || t.status === "postponed")
            .sort((a, b) => {
              const dateA = (a.status === "postponed" ? a.postponedUntil : a.dueDate) ?? "9999-12-31";
              const dateB = (b.status === "postponed" ? b.postponedUntil : b.dueDate) ?? "9999-12-31";
              return dateA.localeCompare(dateB);
            })
            .slice(0, MAX_UPCOMING_ON_DASHBOARD)
            .map((t) => ({
              id: t.id,
              title: t.title,
              date: t.date,
              description: t.description ?? "",
              priority: t.priority,
              status: t.status,
              dueDate: t.dueDate,
              dueTime: t.dueTime,
              notes: t.notes,
              category: t.category,
              sharedWithMe: t.sharedWithMe,
            }));
          setTasks(openTasks);
        } else {
          setTasks([]);
        }
      })
      .catch(() => setTasks([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchTasks();
  }, []);

  useEffect(() => {
    const onUpdated = () => fetchTasks();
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
        fetchTasks();
        if (typeof window !== "undefined") {
          window.dispatchEvent(new CustomEvent("rafeeq-tasks-updated"));
        }
      }
    },
    []
  );

  const handleCompleteTask = useCallback(async (id: string) => {
    const task = tasks.find((t) => t.id === id);
    if (!task) return;
    const body = {
      title: task.title,
      description: task.description ?? "",
      category: task.category ?? "",
      priority: task.priority,
      status: "completed" as const,
      dueDate: task.dueDate ?? "",
      dueTime: task.dueTime ?? "",
      notes: task.notes ?? "",
    };
    const uid = getCurrentUserId();
    const res = await fetch(`/api/tasks/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", ...(uid ? { "X-User-Id": uid } : {}) },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    if (data?.ok) {
      fetchTasks();
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("rafeeq-tasks-updated"));
      }
    }
  }, [tasks]);

  const handleArchiveTask = useCallback(async (id: string) => {
    const uid = getCurrentUserId();
    const res = await fetch(`/api/tasks/${id}`, {
      method: "DELETE",
      headers: uid ? { "X-User-Id": uid } : {},
    });
    const data = await res.json();
    if (data?.ok) {
      fetchTasks();
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("rafeeq-tasks-updated"));
      }
    }
  }, []);

  if (loading) {
    return (
      <section aria-label="المهام القادمة" className="space-y-3">
        <h2 className="text-sm font-semibold text-[#15314B]">المهام القادمة</h2>
        <div className="flex flex-col items-center justify-center rounded-2xl border border-[#E7ECF3] bg-white/60 py-8 text-[14px] text-[#6C7A89]">
          جاري تحميل المهام...
        </div>
      </section>
    );
  }

  return (
    <>
      <UpcomingTasks tasks={tasks} onAddTask={() => setAddTaskOpen(true)} onCompleteTask={handleCompleteTask} onArchiveTask={handleArchiveTask} swipeEnabled={false} />
      <AddTaskModal
        open={addTaskOpen}
        onClose={() => setAddTaskOpen(false)}
        onSave={handleSaveTask}
      />
    </>
  );
}
