"use client";

import { useState, useEffect } from "react";
import { LayoutList, Share2 } from "lucide-react";
import { getCurrentUserId } from "@/lib/auth-client";
import { isTaskOpenForDashboardStats } from "@/lib/dashboard-task-filters";

interface TotalTasksCountProps {
  /** إن وُجد يُستخدم مباشرة (مثلاً من صفحة المهام)؛ وإلا يتم جلب العدد من API */
  count?: number;
  /** عدد المهام المشتركة معك؛ إن وُجد يُستخدم مباشرة، وإلا يُحسب من الطلب */
  sharedCount?: number;
  /** مظهر مضغوط كسطر واحد أو كبطاقة */
  variant?: "inline" | "card";
  className?: string;
}

export function TotalTasksCount({ count: countProp, sharedCount: sharedCountProp, variant = "card", className = "" }: TotalTasksCountProps) {
  const [count, setCount] = useState<number | null>(countProp ?? null);
  const [sharedCount, setSharedCount] = useState<number | null>(sharedCountProp ?? null);
  const [loading, setLoading] = useState(typeof countProp !== "number" && typeof sharedCountProp !== "number");

  const fetchCounts = (signal?: AbortSignal) => {
    const uid = getCurrentUserId();
    const headers: HeadersInit = uid ? { "X-User-Id": uid } : {};
    return fetch("/api/tasks", { headers, signal })
      .then((res) => res.json())
      .then((data) => {
        if (!data?.ok || !Array.isArray(data.tasks)) return { total: 0, shared: 0 };
        const tasks = data.tasks as { sharedWithMe?: boolean; status?: string }[];
        const open = tasks.filter((t) => isTaskOpenForDashboardStats(t.status));
        return {
          total: open.length,
          shared: open.filter((t) => t.sharedWithMe).length,
        };
      })
      .catch(() => ({ total: 0, shared: 0 }));
  };

  useEffect(() => {
    if (typeof countProp === "number") {
      setCount(countProp);
      setLoading(false);
    }
    if (typeof sharedCountProp === "number") {
      setSharedCount(sharedCountProp);
    }
    if (typeof countProp === "number" && typeof sharedCountProp === "number") return;

    setCount(null);
    setSharedCount(null);
    let cancelled = false;
    setLoading(true);
    const ac = new AbortController();
    fetchCounts(ac.signal).then(({ total, shared }) => {
      if (cancelled) return;
      if (typeof countProp !== "number") setCount(total);
      if (typeof sharedCountProp !== "number") setSharedCount(shared);
      setLoading(false);
    });
    return () => {
      cancelled = true;
      ac.abort();
    };
  }, [countProp, sharedCountProp]);

  useEffect(() => {
    const onUpdated = () => {
      if (typeof countProp === "number" && typeof sharedCountProp === "number") return;
      fetchCounts().then(({ total, shared }) => {
        if (typeof countProp !== "number") setCount(total);
        if (typeof sharedCountProp !== "number") setSharedCount(shared);
      });
    };
    window.addEventListener("rafeeq-tasks-updated", onUpdated);
    return () => window.removeEventListener("rafeeq-tasks-updated", onUpdated);
  }, [countProp, sharedCountProp]);

  if (loading && count === null) {
    return (
      <div
        className={`rounded-xl border border-[#E2E8F0] bg-white/80 px-4 py-3 ${className}`}
        dir="rtl"
        aria-hidden
      >
        <span className="text-[14px] text-[#94A3B8]">مهامك الكلية (—) | المهام المشتركة (—)</span>
      </div>
    );
  }

  const total = count ?? 0;
  const shared = sharedCount ?? 0;

  if (variant === "inline") {
    return (
      <p
        className={`text-[14px] text-[#64748B] font-medium ${className}`}
        dir="rtl"
        aria-label={`مهامك الكلية: ${total}، المهام المشتركة: ${shared}`}
      >
        مهامك الكلية ({total}) <span className="text-[#E2E8F0] mx-1">|</span> المهام المشتركة ({shared})
      </p>
    );
  }

  return (
    <div
      className={`flex items-center gap-0 rounded-xl border border-[#E2E8F0] bg-white px-4 py-3 shadow-[0_1px_3px_rgba(0,0,0,0.04)] ${className}`}
      dir="rtl"
      role="status"
      aria-label={`مهامك الكلية: ${total}، المهام المشتركة: ${shared}`}
    >
      {/* مهامك الكلية */}
      <div className="flex flex-1 min-w-0 items-center gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#0E4A8A]/10 text-[#0E4A8A]">
          <LayoutList className="h-5 w-5" strokeWidth={2} />
        </div>
        <div className="min-w-0">
          <p className="text-[13px] font-medium text-[#64748B]">مهامك الكلية</p>
          <p className="text-[18px] font-bold tracking-tight text-[#15314B]">{total}</p>
        </div>
      </div>
      {/* فاصل عمودي */}
      <div className="h-10 w-px shrink-0 bg-[#E2E8F0]" aria-hidden />
      {/* المهام المشتركة */}
      <div className="flex flex-1 min-w-0 items-center gap-3 pr-4">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#0E4A8A]/10 text-[#0E4A8A]">
          <Share2 className="h-5 w-5" strokeWidth={2} />
        </div>
        <div className="min-w-0">
          <p className="text-[13px] font-medium text-[#64748B]">المهام المشتركة</p>
          <p className="text-[18px] font-bold tracking-tight text-[#15314B]">{shared}</p>
        </div>
      </div>
    </div>
  );
}
