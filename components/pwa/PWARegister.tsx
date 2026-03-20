"use client";

import { useEffect } from "react";

/**
 * يسجّل Service Worker للتخزين المؤقت ودعم التطبيق كـ PWA.
 * يعمل في الخلفية ولا يعرض أي واجهة.
 */
export function PWARegister() {
  useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;

    const register = async () => {
      try {
        const reg = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
        if (reg.waiting) reg.waiting.postMessage({ type: "SKIP_WAITING" });
      } catch {
        // تجاهل فشل التسجيل (مثلاً في وضع التطوير)
      }
    };

    register();
  }, []);

  return null;
}
