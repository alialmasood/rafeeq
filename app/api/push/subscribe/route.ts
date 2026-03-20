import { NextResponse } from "next/server";
import { dbPool } from "@/lib/db";
import {
  ensurePushSubscriptionsTable,
  savePushSubscription,
} from "@/lib/push-subscriptions-db";

function getCurrentUserId(request: Request): string | null {
  return request.headers.get("X-User-Id")?.trim() || null;
}

/** POST: حفظ اشتراك Web Push للمستخدم الحالي */
export async function POST(request: Request) {
  try {
    const userId = getCurrentUserId(request);
    if (!userId) {
      return NextResponse.json({ ok: false, error: "غير مصرح" }, { status: 401 });
    }

    const body = await request.json();
    const { endpoint, keys } = body as {
      endpoint?: string;
      keys?: { p256dh?: string; auth?: string };
    };

    if (
      !endpoint ||
      typeof endpoint !== "string" ||
      !keys?.p256dh ||
      !keys?.auth
    ) {
      return NextResponse.json(
        { ok: false, error: "بيانات اشتراك غير صالحة" },
        { status: 400 }
      );
    }

    const userAgent = request.headers.get("User-Agent")?.slice(0, 500) ?? null;

    const client = await dbPool.connect();
    try {
      await ensurePushSubscriptionsTable(client);
      await savePushSubscription(client, {
        userId,
        endpoint,
        p256dh: keys.p256dh,
        auth: keys.auth,
        userAgent,
      });
      return NextResponse.json({ ok: true });
    } finally {
      client.release();
    }
  } catch (e) {
    console.error("POST /api/push/subscribe", e);
    return NextResponse.json(
      { ok: false, error: "فشل حفظ الاشتراك" },
      { status: 500 }
    );
  }
}
