/**
 * إرسال إشعار Web Push للمستخدمين.
 */

import webpush from "web-push";
import type { PushSubscriptionRow } from "./push-subscriptions-db";

const VAPID_PUBLIC =
  process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || process.env.VAPID_PUBLIC_KEY;
const VAPID_PRIVATE = process.env.VAPID_PRIVATE_KEY;

let configured = false;

function ensureConfigured() {
  if (configured) return true;
  if (!VAPID_PUBLIC || !VAPID_PRIVATE) return false;
  webpush.setVapidDetails(
    "mailto:support@rafeeq.app",
    VAPID_PUBLIC,
    VAPID_PRIVATE
  );
  configured = true;
  return true;
}

export interface PushPayload {
  title: string;
  body?: string | null;
  url?: string;
  tag?: string;
  data?: Record<string, unknown>;
}

export async function sendPushToSubscription(
  subscription: PushSubscriptionRow,
  payload: PushPayload
): Promise<boolean> {
  if (!ensureConfigured()) return false;

  const pushSubscription = {
    endpoint: subscription.endpoint,
    keys: {
      p256dh: subscription.p256dh,
      auth: subscription.auth,
    },
  };

  const data = { url: payload.url ?? "/dashboard", ...payload.data };
  const payloadStr = JSON.stringify({
    title: payload.title,
    body: payload.body ?? "",
    icon: "/rafeeq-logo.png",
    tag: payload.tag ?? "rafeeq-default",
    data,
  });

  try {
    await webpush.sendNotification(pushSubscription, payloadStr);
    return true;
  } catch (e) {
    // 404/410 = اشتراك منتهي، يُحذف لاحقاً
    const status = (e as { statusCode?: number })?.statusCode;
    if (status === 404 || status === 410) {
      // يمكن إضافة حذف الاشتراك من DB هنا
    }
    console.error("sendPushToSubscription", e);
    return false;
  }
}
