import { NextResponse } from "next/server";
import { dbPool } from "@/lib/db";
import { ensureNotificationsTable } from "@/lib/notifications-db";

function getCurrentUserId(request: Request): string | null {
  return request.headers.get("X-User-Id")?.trim() || null;
}

/** GET: عدد الإشعارات غير المقروءة */
export async function GET(request: Request) {
  try {
    const userId = getCurrentUserId(request);
    if (!userId) {
      return NextResponse.json({ ok: true, unreadCount: 0 });
    }

    const client = await dbPool.connect();
    try {
      await ensureNotificationsTable(client);
      const result = await client.query(
        `SELECT COUNT(*)::int AS c FROM notifications WHERE user_id = $1 AND sent_at IS NOT NULL AND is_read = FALSE`,
        [userId]
      );
      const unreadCount = (result.rows[0] as { c: number })?.c ?? 0;
      return NextResponse.json({ ok: true, unreadCount });
    } finally {
      client.release();
    }
  } catch (e) {
    console.error("GET /api/notifications/unread-count", e);
    return NextResponse.json({ ok: false, error: "فشل جلب العدد" }, { status: 500 });
  }
}
