import { NextResponse } from "next/server";
import { dbPool } from "@/lib/db";
import { ensureNotificationsTable } from "@/lib/notifications-db";

function getCurrentUserId(request: Request): string | null {
  return request.headers.get("X-User-Id")?.trim() || null;
}

const TABS = ["all", "unread", "tasks", "messages"] as const;
const TASK_TYPES = ["task_reminder", "task_due", "task_assigned", "task_shared", "task_updated", "task_postponed", "task_completed"];
const MESSAGE_TYPES = ["task_message"];

/** GET: قائمة الإشعارات للمستخدم الحالي (المُرسلة فقط sent_at IS NOT NULL) */
export async function GET(request: Request) {
  try {
    const userId = getCurrentUserId(request);
    if (!userId) {
      return NextResponse.json({ ok: true, notifications: [], unreadCount: 0 });
    }

    const { searchParams } = new URL(request.url);
    const tab = searchParams.get("tab") as (typeof TABS)[number] | null;
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get("limit") || "50", 10)));

    const client = await dbPool.connect();
    try {
      await ensureNotificationsTable(client);

      let typeFilter = "";
      const params: unknown[] = [userId];
      if (tab === "unread") {
        typeFilter = " AND n.is_read = FALSE";
      } else if (tab === "tasks") {
        typeFilter = " AND n.type IN ('task_reminder','task_due','task_assigned','task_shared','task_updated','task_postponed','task_completed')";
      } else if (tab === "messages") {
        typeFilter = " AND n.type = 'task_message'";
      }

      params.push(limit);
      const result = await client.query(
        `SELECT n.id, n.actor_id, n.type, n.title, n.body, n.entity_type, n.entity_id, n.is_read, n.read_at, n.created_at, n.sent_at,
                u.full_name AS actor_name
         FROM notifications n
         LEFT JOIN users u ON u.id = n.actor_id
         WHERE n.user_id = $1 AND n.sent_at IS NOT NULL ${typeFilter}
         ORDER BY n.sent_at DESC, n.created_at DESC
         LIMIT $2`,
        params
      );

      const notifications = (result.rows as Record<string, unknown>[]).map((r) => ({
        id: r.id,
        actorId: r.actor_id,
        actorName: r.actor_name ?? null,
        type: r.type,
        title: r.title,
        body: r.body ?? null,
        entityType: r.entity_type ?? "task",
        entityId: r.entity_id ?? null,
        isRead: Boolean(r.is_read),
        readAt: r.read_at ?? null,
        createdAt: r.created_at,
        sentAt: r.sent_at,
      }));

      const countResult = await client.query(
        `SELECT COUNT(*)::int AS c FROM notifications WHERE user_id = $1 AND sent_at IS NOT NULL AND is_read = FALSE`,
        [userId]
      );
      const unreadCount = (countResult.rows[0] as { c: number })?.c ?? 0;

      return NextResponse.json({ ok: true, notifications, unreadCount });
    } finally {
      client.release();
    }
  } catch (e) {
    console.error("GET /api/notifications", e);
    return NextResponse.json({ ok: false, error: "فشل جلب الإشعارات" }, { status: 500 });
  }
}

/** POST: تعليم الكل كمقروء */
export async function POST(request: Request) {
  try {
    const userId = getCurrentUserId(request);
    if (!userId) {
      return NextResponse.json({ ok: false, error: "غير مصرح" }, { status: 401 });
    }

    const client = await dbPool.connect();
    try {
      await ensureNotificationsTable(client);
      await client.query(
        `UPDATE notifications SET is_read = TRUE, read_at = CURRENT_TIMESTAMP WHERE user_id = $1 AND sent_at IS NOT NULL`,
        [userId]
      );
      return NextResponse.json({ ok: true });
    } finally {
      client.release();
    }
  } catch (e) {
    console.error("POST /api/notifications (mark-all-read)", e);
    return NextResponse.json({ ok: false, error: "فشل تعليم الإشعارات" }, { status: 500 });
  }
}

/** DELETE: حذف الإشعارات — الكل أو المقروءة فقط حسب ?readOnly=true */
export async function DELETE(request: Request) {
  try {
    const userId = getCurrentUserId(request);
    if (!userId) {
      return NextResponse.json({ ok: false, error: "غير مصرح" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const readOnly = searchParams.get("readOnly") === "true";

    const client = await dbPool.connect();
    try {
      await ensureNotificationsTable(client);
      if (readOnly) {
        await client.query(
          `DELETE FROM notifications WHERE user_id = $1 AND sent_at IS NOT NULL AND is_read = TRUE`,
          [userId]
        );
      } else {
        await client.query(
          `DELETE FROM notifications WHERE user_id = $1 AND sent_at IS NOT NULL`,
          [userId]
        );
      }
      return NextResponse.json({ ok: true });
    } finally {
      client.release();
    }
  } catch (e) {
    console.error("DELETE /api/notifications", e);
    return NextResponse.json({ ok: false, error: "فشل حذف الإشعارات" }, { status: 500 });
  }
}
