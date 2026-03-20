"use client";

import { useState, useEffect } from "react";
import { RecentActivity, type ActivityItem } from "@/components/dashboard/RecentActivity";
import { getCurrentUserId } from "@/lib/auth-client";

/** مهمة من API مع تاريخ الإنشاء/التحديث */
interface TaskForActivity {
  id: string;
  title: string;
  status?: string;
  createdAt?: string | null;
  updatedAt?: string | null;
}

const MAX_ACTIVITY_ITEMS = 8;

/** تحويل تاريخ ISO إلى "منذ X دقيقة/ساعة/يوم" بالعربية */
function getRelativeTimeAr(isoDate: string): string {
  const date = new Date(isoDate);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / (60 * 1000));
  const diffHours = Math.floor(diffMs / (60 * 60 * 1000));
  const diffDays = Math.floor(diffMs / (24 * 60 * 60 * 1000));

  if (diffMins < 1) return "الآن";
  if (diffMins < 60) {
    const unit = diffMins === 1 ? "دقيقة" : diffMins === 2 ? "دقيقتين" : "دقائق";
    return `منذ ${diffMins} ${unit}`;
  }
  if (diffHours < 24) {
    const unit = diffHours === 1 ? "ساعة" : diffHours === 2 ? "ساعتين" : "ساعات";
    return `منذ ${diffHours} ${unit}`;
  }
  if (diffDays < 7) {
    const unit = diffDays === 1 ? "يوم" : diffDays === 2 ? "يومين" : "أيام";
    return `منذ ${diffDays} ${unit}`;
  }
  return date.toLocaleDateString("ar-SA", { day: "numeric", month: "short" });
}

function toActivityItems(tasks: TaskForActivity[]): ActivityItem[] {
  const withDate = tasks
    .filter((t) => t.createdAt && t.status !== "completed" && t.status !== "archived")
    .map((t) => ({
      id: t.id,
      title: `إنشاء مهمة: ${(t.title || "بدون عنوان").trim()}`,
      meta: getRelativeTimeAr(t.createdAt!),
      createdAt: t.createdAt!,
    }));
  withDate.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  return withDate.slice(0, MAX_ACTIVITY_ITEMS).map(({ id, title, meta }) => ({ id, title, meta }));
}

export function DashboardRecentActivitySection() {
  const [items, setItems] = useState<ActivityItem[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchItems = () => {
    setLoading(true);
    const uid = getCurrentUserId();
    fetch("/api/tasks", { headers: uid ? { "X-User-Id": uid } : {} })
      .then((res) => res.json())
      .then((data) => {
        if (data?.ok && Array.isArray(data.tasks)) {
          setItems(toActivityItems(data.tasks as TaskForActivity[]));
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

  return <RecentActivity items={items} loading={loading} />;
}
