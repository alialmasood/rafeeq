import { NextResponse } from "next/server";
import { dbPool } from "@/lib/db";
import { ensureTaskUpdatesTable } from "@/lib/shared-tasks-db";
import { ensureNotificationsTable } from "@/lib/notifications-db";
import { createImmediateNotification, getTaskRecipientIds } from "@/lib/notifications";

function getCurrentUserId(request: Request): string | null {
  return request.headers.get("X-User-Id")?.trim() || null;
}

/** GET: جلب تحديثات المهمة (أين وصلت المهمة) */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: taskId } = await params;
    if (!taskId) {
      return NextResponse.json({ ok: false, error: "معرف المهمة مطلوب" }, { status: 400 });
    }

    const client = await dbPool.connect();
    try {
      await ensureTaskUpdatesTable(client);
      const result = await client.query(
        `SELECT tu.id, tu.task_id, tu.user_id, tu.content, tu.created_at, u.full_name
         FROM task_updates tu
         LEFT JOIN users u ON u.id = tu.user_id
         WHERE tu.task_id = $1
         ORDER BY tu.created_at ASC`,
        [taskId]
      );
      const updates = (result.rows as { id: string; user_id: string; content: string; created_at: unknown; full_name: string | null }[]).map(
        (r) => ({
          id: r.id,
          userId: r.user_id,
          userName: r.full_name ?? "مستخدم",
          content: r.content,
          createdAt: r.created_at != null && typeof (r.created_at as Date).toISOString === "function"
            ? (r.created_at as Date).toISOString()
            : String(r.created_at),
        })
      );
      return NextResponse.json({ ok: true, updates });
    } finally {
      client.release();
    }
  } catch (e) {
    console.error("GET /api/tasks/[id]/updates", e);
    return NextResponse.json({ ok: false, error: "فشل جلب التحديثات" }, { status: 500 });
  }
}

/** POST: إضافة تحديث (مالك المهمة أو مشارك) */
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
    const content = (body as { content?: string }).content;
    if (typeof content !== "string" || !content.trim()) {
      return NextResponse.json({ ok: false, error: "نص التحديث مطلوب" }, { status: 400 });
    }

    const client = await dbPool.connect();
    try {
      await ensureTaskUpdatesTable(client);
      const taskCheck = await client.query(
        `SELECT id, user_id, title FROM tasks WHERE id = $1 AND deleted_at IS NULL`,
        [taskId]
      );
      if (!taskCheck.rows.length) {
        return NextResponse.json({ ok: false, error: "المهمة غير موجودة" }, { status: 404 });
      }
      const task = taskCheck.rows[0] as { id: string; user_id: string | null; title: string };
      const isOwner = task.user_id === currentUserId;
      const sharedCheck = await client.query(
        `SELECT 1 FROM task_shared_with WHERE task_id = $1 AND user_id = $2`,
        [taskId, currentUserId]
      );
      const isShared = sharedCheck.rows.length > 0;
      if (!isOwner && !isShared) {
        return NextResponse.json({ ok: false, error: "غير مصرح لك بإضافة تحديث لهذه المهمة" }, { status: 403 });
      }

      const { randomUUID } = await import("crypto");
      const id = randomUUID();
      await client.query(
        `INSERT INTO task_updates (id, task_id, user_id, content) VALUES ($1, $2, $3, $4)`,
        [id, taskId, currentUserId, content.trim()]
      );
      const created = await client.query(
        `SELECT id, content, created_at FROM task_updates WHERE id = $1`,
        [id]
      );
      const row = created.rows[0] as { id: string; content: string; created_at: unknown };
      const userRes = await client.query(`SELECT full_name FROM users WHERE id = $1`, [currentUserId]);
      const userName = userRes.rows[0] ? (userRes.rows[0] as { full_name: string }).full_name : "مستخدم";
      const createdAt = row.created_at != null && typeof (row.created_at as Date).toISOString === "function"
        ? (row.created_at as Date).toISOString()
        : String(row.created_at);

      await ensureNotificationsTable(client);
      const recipients = await getTaskRecipientIds(client, taskId, currentUserId);
      const taskTitle = task.title ? `«${task.title}»` : "مهمة";
      for (const recipientId of recipients) {
        await createImmediateNotification(client, {
          userId: recipientId,
          actorId: currentUserId,
          type: "task_message",
          title: "رسالة جديدة في متابعة المهمة",
          body: taskTitle,
          entityType: "task",
          entityId: taskId,
        });
      }

      return NextResponse.json({
        ok: true,
        update: { id: row.id, userId: currentUserId, userName, content: row.content, createdAt },
      });
    } finally {
      client.release();
    }
  } catch (e) {
    console.error("POST /api/tasks/[id]/updates", e);
    return NextResponse.json({ ok: false, error: "فشل إضافة التحديث" }, { status: 500 });
  }
}
