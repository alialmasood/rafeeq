"use client";

import { useEffect } from "react";

const TASKS_UPDATED_EVENT = "rafeeq-tasks-updated";
const POLL_INTERVAL_MS = 25_000; // تحديث دوري كل 25 ثانية للإشعارات والمهام المشتركة

/**
 * يطلق حدث تحديث المهام:
 * 1) عند العودة للتاب (visibilitychange)
 * 2) بشكل دوري كل 25 ثانية عند كون الصفحة مرئية (لإظهار الإشعارات والمهام المشتركة فوراً دون إعادة تحميل)
 */
export function TasksRefreshPolling() {
  useEffect(() => {
    function dispatchUpdate() {
      if (document.visibilityState === "visible") {
        window.dispatchEvent(new CustomEvent(TASKS_UPDATED_EVENT));
      }
    }

    // تحديث فوري عند العودة للتاب
    function onVisible() {
      dispatchUpdate();
    }

    document.addEventListener("visibilitychange", onVisible);

    // تحديث دوري عند كون الصفحة مرئية (للإشعارات والمهام المشتركة الجديدة)
    const interval = setInterval(dispatchUpdate, POLL_INTERVAL_MS);

    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      clearInterval(interval);
    };
  }, []);

  return null;
}
