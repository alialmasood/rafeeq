"use client";

import { useEffect, useRef, useCallback } from "react";
import { usePathname } from "next/navigation";
import { getCurrentUserId } from "@/lib/auth-client";

const POLL_INTERVAL_MS = 45_000; // استعلام الإشعارات عند الخلفية كل 45 ثانية
const STORAGE_KEY_SHOWN = "rafeeq-notif-shown-ids";
const STORAGE_KEY_PUSH_SUBSCRIBED = "rafeeq-push-subscribed";

type NotificationPayload = {
  id: string;
  title: string;
  body: string | null;
  entityType: string;
  entityId: string | null;
};

function getShownIds(): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY_SHOWN);
    if (!raw) return new Set();
    const arr = JSON.parse(raw) as string[];
    return new Set(Array.isArray(arr) ? arr : []);
  } catch {
    return new Set();
  }
}

function addShownId(id: string): void {
  if (typeof window === "undefined") return;
  try {
    const set = getShownIds();
    set.add(id);
    const arr = Array.from(set);
    if (arr.length > 100) arr.splice(0, arr.length - 80); // تجنب تراكم كبير
    sessionStorage.setItem(STORAGE_KEY_SHOWN, JSON.stringify(arr));
  } catch {
    /* ignore */
  }
}

function showNativeNotification(n: NotificationPayload): void {
  if (typeof window === "undefined" || !("Notification" in window)) return;
  if (Notification.permission !== "granted") return;

  const title = n.title || "رفيق";
  const body = n.body || "";
  const nHandle = new Notification(title, {
    body: body || undefined,
    icon: "/rafeeq-logo.png",
    tag: `rafeeq-${n.id}`,
    requireInteraction: false,
  });

  nHandle.onclick = () => {
    nHandle.close();
    window.focus();
    if (n.entityType === "task" && n.entityId) {
      window.location.href = `/dashboard/tasks?taskId=${n.entityId}`;
    } else {
      window.location.href = "/dashboard";
    }
  };
}

async function requestPermission(): Promise<NotificationPermission> {
  if (typeof window === "undefined" || !("Notification" in window)) return "denied";
  if (Notification.permission === "granted") return "granted";
  if (Notification.permission === "denied") return "denied";
  try {
    const perm = await Notification.requestPermission();
    return perm;
  } catch {
    return "denied";
  }
}

async function subscribeAndSendToServer(userId: string): Promise<void> {
  if (!("serviceWorker" in navigator) || !("PushManager" in window)) return;
  try {
    if (sessionStorage.getItem(STORAGE_KEY_PUSH_SUBSCRIBED) === "1") return;

    const reg = await navigator.serviceWorker.ready;
    if (!reg.pushManager) return;

    const vapidRes = await fetch("/api/push/vapid-public");
    const vapidData = await vapidRes.json();
    if (!vapidData.ok || !vapidData.publicKey) return;

    const vapidKey = urlBase64ToUint8Array(vapidData.publicKey);
    const sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: vapidKey as unknown as BufferSource,
    });

    const subscription = sub.toJSON();
    if (!subscription.endpoint || !subscription.keys?.p256dh || !subscription.keys?.auth)
      return;

    const res = await fetch("/api/push/subscribe", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-User-Id": userId,
      },
      body: JSON.stringify({
        endpoint: subscription.endpoint,
        keys: { p256dh: subscription.keys.p256dh, auth: subscription.keys.auth },
      }),
    });

    if (res.ok) sessionStorage.setItem(STORAGE_KEY_PUSH_SUBSCRIBED, "1");
  } catch {
    /* ignore */
  }
}

function urlBase64ToUint8Array(base64: string): Uint8Array {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const b64 = (base64 + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(b64);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

/**
 * عند وضع التطبيق في الخلفية، يستمر بالتصويت للإشعارات ويعرضها كنظامية حتى مع "إغلاق" التطبيق.
 * يضمن عمل الإشعارات حتى عند تقليل التطبيق أو التبديل إلى تطبيق آخر.
 */
export function BackgroundNotificationPusher() {
  const pathname = usePathname();
  const isDashboard = pathname?.startsWith("/dashboard");
  const shownRef = useRef<Set<string>>(getShownIds());
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const pollAndShow = useCallback(async () => {
    if (document.visibilityState !== "hidden") return;
    const userId = getCurrentUserId();
    if (!userId) return;
    if (Notification.permission !== "granted") return;

    try {
      const res = await fetch("/api/notifications?tab=unread&limit=15", {
        headers: { "X-User-Id": userId },
      });
      const data = await res.json();
      if (!data.ok || !Array.isArray(data.notifications)) return;

      const list = data.notifications as NotificationPayload[];
      const shown = shownRef.current;

      for (const n of list) {
        if (!n.id || shown.has(n.id)) continue;
        shown.add(n.id);
        addShownId(n.id);
        showNativeNotification(n);
      }
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    if (!isDashboard || typeof window === "undefined") return;

    const userId = getCurrentUserId();
    if (!userId) return;

    let cleared = false;

    const onVisible = () => {
      if (Notification.permission !== "granted") return;
      if (document.visibilityState === "hidden") {
        pollAndShow();
        if (!cleared) pollRef.current = setInterval(pollAndShow, POLL_INTERVAL_MS);
      } else {
        if (pollRef.current) {
          clearInterval(pollRef.current);
          pollRef.current = null;
        }
      }
    };

    document.addEventListener("visibilitychange", onVisible);
    requestPermission().then((perm) => {
      if (perm === "granted") {
        subscribeAndSendToServer(userId);
      }
      onVisible();
    });

    return () => {
      cleared = true;
      document.removeEventListener("visibilitychange", onVisible);
      if (pollRef.current) {
        clearInterval(pollRef.current);
        pollRef.current = null;
      }
    };
  }, [isDashboard, pollAndShow]);

  return null;
}
