"use client";

import { useState, useCallback } from "react";
import { FloatingActionButton } from "@/components/ui/FloatingActionButton";
import { AddTaskModal, type AddTaskFormData } from "@/components/dashboard/AddTaskModal";
import { getCurrentUserId } from "@/lib/auth-client";

export function DashboardFloatingActionWithModal() {
  const [addTaskOpen, setAddTaskOpen] = useState(false);

  const handleAction = useCallback((actionKey: string) => {
    if (actionKey === "task") {
      setAddTaskOpen(true);
    }
    // باقي الإجراءات (ملاحظة، اجتماع، إلخ) يمكن ربطها لاحقاً
  }, []);

  const handleSaveTask = useCallback(async (form: AddTaskFormData) => {
    const uid = getCurrentUserId();
    const res = await fetch("/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(uid ? { "X-User-Id": uid } : {}) },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    if (data?.ok) {
      setAddTaskOpen(false);
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("rafeeq-tasks-updated"));
      }
    }
  }, []);

  return (
    <>
      <FloatingActionButton
        ariaLabel="إضافة سريع"
        onAction={handleAction}
      />
      <AddTaskModal
        open={addTaskOpen}
        onClose={() => setAddTaskOpen(false)}
        onSave={handleSaveTask}
      />
    </>
  );
}
