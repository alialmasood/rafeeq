import { NextResponse } from "next/server";
import { dbPool } from "@/lib/db";
import { ensureTasksTable } from "@/lib/tasks-db";
import { ensureTaskSharedWithTable } from "@/lib/shared-tasks-db";
import { ensureNotificationsTable } from "@/lib/notifications-db";
import { createImmediateNotification } from "@/lib/notifications";

function getCurrentUserId(request: Request): string | null {
  return request.headers.get("X-User-Id")?.trim() || null;
}

/** POST: مشاركة المهمة مع مجموعة مستخدمين (إضافة إلى task_shared_with) */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const currentUserId = getCurrentUserId(request);
    if (!currentUserId) {
      return NextResponse.json({ ok: false, error: "المستخدم الحالي غير معروف" }, { status: 401 });
    }

    const { id: taskId } = await params;
    if (!taskId) {
      return NextResponse.json({ ok: false, error: "معرف المهمة مطلوب" }, { status: 400 });
    }

    const body = await request.json();
    const userIds = (body as { userIds?: string[] }).userIds;
    if (!Array.isArray(userIds) || userIds.length === 0) {
      return NextResponse.json({ ok: false, error: "يجب اختيار عضو واحد على الأقل" }, { status: 400 });
    }

    const validIds = userIds.filter((x) => typeof x === "string" && x.trim().length > 0);
    if (validIds.length === 0) {
      return NextResponse.json({ ok: false, error: "يجب اختيار عضو واحد على الأقل" }, { status: 400 });
    }

    const client = await dbPool.connect();
    try {
      await ensureTasksTable(client);
      await ensureTaskSharedWithTable(client);

      const existing = await client.query(`SELECT id, user_id, title FROM tasks WHERE id = $1 AND deleted_at IS NULL`, [taskId]);
      if (!existing.rows.length) {
        return NextResponse.json({ ok: false, error: "المهمة غير موجودة" }, { status: 404 });
      }
      const task = existing.rows[0] as { user_id: string | null; title: string };
      if (task.user_id != null && task.user_id !== currentUserId) {
        return NextResponse.json({ ok: false, error: "غير مصرح لك بمشاركة هذه المهمة؛ المالك فقط يمكنه المشاركة" }, { status: 403 });
      }

      await ensureNotificationsTable(client);

      for (const userId of validIds) {
        await client.query(
          `INSERT INTO task_shared_with (task_id, user_id, shared_by_user_id)
           VALUES ($1, $2, $3)
           ON CONFLICT (task_id, user_id) DO NOTHING`,
          [taskId, userId, currentUserId]
        );
        await createImmediateNotification(client, {
          userId,
          actorId: currentUserId,
          type: "task_shared",
          title: "مشاركة مهمة معك",
          body: task.title ? `«${task.title}»` : null,
          entityType: "task",
          entityId: taskId,
        });
      }

      await client.query(
        `UPDATE tasks SET shared = TRUE, updated_at = CURRENT_TIMESTAMP WHERE id = $1`,
        [taskId]
      );

      return NextResponse.json({ ok: true });
    } finally {
      client.release();
    }
  } catch (e) {
    console.error("POST /api/tasks/[id]/share", e);
    return NextResponse.json({ ok: false, error: "فشل مشاركة المهمة" }, { status: 500 });
  }
}
