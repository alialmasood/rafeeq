import { NextResponse } from "next/server";
import { dbPool } from "@/lib/db";
import { ensureTasksTable } from "@/lib/tasks-db";
import { ensureNotificationsTable } from "@/lib/notifications-db";
import { createImmediateNotification, getTaskRecipientIds, getReminderMinutes, scheduleTaskReminders } from "@/lib/notifications";
import { getTimeGroup, getTaskDateDisplay } from "@/lib/tasks";

function getCurrentUserId(request: Request): string | null {
  return request.headers.get("X-User-Id")?.trim() || null;
}

/** التحقق من أن المستخدم الحالي هو مالك المهمة (user_id = currentUserId) */
async function requireTaskOwner(client: { query: (q: string, p?: unknown[]) => Promise<{ rows: { user_id: string | null }[] }> }, taskId: string, currentUserId: string | null) {
  if (!currentUserId) return false;
  const r = await client.query(`SELECT user_id FROM tasks WHERE id = $1`, [taskId]);
  const row = r.rows[0];
  if (!row) return false;
  const ownerId = row.user_id;
  return ownerId != null && ownerId === currentUserId;
}
import type { TimeGroupId } from "@/lib/tasks";
import type { TaskStatus } from "@/lib/tasks";

type TaskResponse = {
  id: string;
  title: string;
  date: string;
  description: string;
  priority: "high" | "medium" | "low";
  status: TaskStatus;
  timeGroup: TimeGroupId;
  category?: string;
  sharedWith?: string | null;
  hasAttachment?: boolean;
  hasReminder?: boolean;
  hasComments?: boolean;
  progress?: number | null;
  notes?: string;
  dueDate?: string | null;
  dueTime?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
  completedAt?: string | null;
  postponedAt?: string | null;
  postponedUntil?: string | null;
  archivedAt?: string | null;
  attachmentUrls?: string[];
};

const VALID_STATUSES: TaskStatus[] = ["active", "completed", "postponed", "archived"];
function normalizeStatus(s: string): TaskStatus {
  if (VALID_STATUSES.includes(s as TaskStatus)) return s as TaskStatus;
  if (s === "completed") return "completed";
  return "active";
}

function parseAttachmentUrls(val: unknown): string[] | undefined {
  if (val == null) return undefined;
  if (Array.isArray(val)) return val.every((x) => typeof x === "string") ? (val as string[]) : undefined;
  if (typeof val === "string") {
    try {
      const arr = JSON.parse(val);
      return Array.isArray(arr) && arr.every((x: unknown) => typeof x === "string") ? (arr as string[]) : undefined;
    } catch {
      return undefined;
    }
  }
  return undefined;
}

function mapRowToTask(row: {
  id: string;
  title: string;
  description: string | null;
  category: string | null;
  priority: string;
  status: string;
  due_date: string | null;
  due_time: string | null;
  postponed_until: string | null;
  has_attachment: boolean;
  has_reminder: boolean;
  has_comments: boolean;
  progress: number | null;
  assigned_to: string | null;
  notes: string | null;
  attachment_urls?: unknown;
  created_at?: unknown;
  updated_at?: unknown;
  completed_at?: unknown;
  postponed_at?: unknown;
  archived_at?: unknown;
}): TaskResponse {
  const status = normalizeStatus(row.status);
  const dueDate = row.due_date;
  const dueTime = row.due_time;
  const postponedUntil = row.postponed_until;
  const timeGroup = getTimeGroup(status === "postponed" ? postponedUntil : dueDate, postponedUntil);
  const date = getTaskDateDisplay(status === "postponed" && postponedUntil ? postponedUntil : dueDate, dueTime);
  const toIso = (v: unknown): string | undefined => {
    if (v == null) return undefined;
    if (typeof v === "string") return v;
    if (typeof (v as Date).toISOString === "function") return (v as Date).toISOString();
    return undefined;
  };
  const attachmentUrls = parseAttachmentUrls(row.attachment_urls);
  return {
    id: row.id,
    title: row.title,
    date,
    description: row.description ?? "",
    priority: row.priority as TaskResponse["priority"],
    status,
    timeGroup,
    category: row.category ?? undefined,
    sharedWith: row.assigned_to ?? null,
    hasAttachment: row.has_attachment,
    hasReminder: row.has_reminder,
    hasComments: row.has_comments,
    progress: row.progress ?? undefined,
    notes: row.notes ?? undefined,
    dueDate: dueDate ?? undefined,
    dueTime: dueTime ?? undefined,
    createdAt: toIso(row.created_at) ?? undefined,
    updatedAt: toIso(row.updated_at) ?? undefined,
    completedAt: toIso(row.completed_at) ?? undefined,
    postponedAt: toIso(row.postponed_at) ?? undefined,
    postponedUntil: postponedUntil ?? undefined,
    archivedAt: toIso(row.archived_at) ?? undefined,
    attachmentUrls: attachmentUrls?.length ? attachmentUrls : undefined,
  };
}

/** DELETE: أرشفة (افتراضي) أو حذف نهائي عند ?permanent=true. للمالك فقط. */
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    if (!id) {
      return NextResponse.json({ ok: false, error: "معرف المهمة مطلوب" }, { status: 400 });
    }
    const currentUserId = getCurrentUserId(request);
    const url = new URL(request.url);
    const permanent = url.searchParams.get("permanent") === "true";

    const client = await dbPool.connect();
    try {
      await ensureTasksTable(client);
      const isOwner = await requireTaskOwner(client, id, currentUserId);
      if (!isOwner) {
        return NextResponse.json({ ok: false, error: "غير مصرح لك بتعديل هذه المهمة" }, { status: 403 });
      }
      if (permanent) {
        const result = await client.query(`DELETE FROM tasks WHERE id = $1 RETURNING id`, [id]);
        if (result.rowCount === 0) {
          return NextResponse.json({ ok: false, error: "المهمة غير موجودة" }, { status: 404 });
        }
        return NextResponse.json({ ok: true });
      }
      const result = await client.query(
        `UPDATE tasks SET status = 'archived', archived_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
         WHERE id = $1 AND deleted_at IS NULL
         RETURNING id`,
        [id]
      );
      if (result.rowCount === 0) {
        return NextResponse.json({ ok: false, error: "المهمة غير موجودة" }, { status: 404 });
      }
      return NextResponse.json({ ok: true });
    } finally {
      client.release();
    }
  } catch (e) {
    console.error("DELETE /api/tasks/[id]", e);
    return NextResponse.json({ ok: false, error: "فشل تنفيذ العملية" }, { status: 500 });
  }
}

/** PATCH: تحديث مهمة مع دورة الحالة (active | completed | postponed | archived) */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    if (!id) {
      return NextResponse.json({ ok: false, error: "معرف المهمة مطلوب" }, { status: 400 });
    }
    const body = await request.json();
    const {
      title,
      description,
      category,
      priority,
      status,
      dueDate,
      dueTime,
      completedAt,
      postponedAt,
      postponedUntil,
      archivedAt,
      reminder,
      reminderTime,
      reminderPreset,
      recurring,
      recurringType,
      shared,
      assignedTo,
      notes,
      attachmentUrls,
    } = body as Record<string, unknown>;
    const urls = Array.isArray(attachmentUrls) && attachmentUrls.every((x): x is string => typeof x === "string")
      ? attachmentUrls
      : undefined;
    const hasAttachment = urls != null && urls.length > 0;
    const attachmentUrlsJson = hasAttachment ? JSON.stringify(urls) : null;

    if (!title || typeof title !== "string" || !title.trim()) {
      return NextResponse.json({ ok: false, error: "عنوان المهمة مطلوب" }, { status: 400 });
    }

    const currentUserId = getCurrentUserId(request);
    const client = await dbPool.connect();
    try {
      await ensureTasksTable(client);
      const isOwner = await requireTaskOwner(client, id, currentUserId);
      if (!isOwner) {
        return NextResponse.json({ ok: false, error: "غير مصرح لك بتعديل هذه المهمة" }, { status: 403 });
      }
      const newStatus = status != null && VALID_STATUSES.includes(String(status) as TaskStatus) ? String(status) : undefined;
      const setCompletedAt = newStatus === "completed" ? "CURRENT_TIMESTAMP" : "NULL";
      const setPostponedAt = newStatus === "postponed" ? "CURRENT_TIMESTAMP" : "NULL";
      const setPostponedUntil = newStatus === "postponed" && postponedUntil != null && String(postponedUntil).trim() !== "" ? `$18` : "NULL";
      const setArchivedAt = newStatus === "archived" ? "CURRENT_TIMESTAMP" : (newStatus === "active" ? "NULL" : undefined);

      const postponedUntilVal =
        postponedUntil != null && String(postponedUntil).trim() !== "" ? String(postponedUntil).trim() : "";

      const result = await client.query(
        `UPDATE tasks SET
          title = $2, description = $3, category = $4, priority = $5, status = COALESCE($6, status),
          due_date = $7, due_time = $8, reminder = $9, reminder_time = $10, reminder_preset = $11,
          recurring = $12, recurring_type = $13, shared = $14, assigned_to = $15, notes = $16,
          has_reminder = $17, has_attachment = COALESCE($19, has_attachment), attachment_urls = COALESCE($20, attachment_urls), updated_at = CURRENT_TIMESTAMP,
          completed_at = CASE WHEN $6::text = 'completed' THEN CURRENT_TIMESTAMP WHEN $6::text = 'active' THEN NULL ELSE completed_at END,
          postponed_at = CASE WHEN $6::text = 'postponed' THEN CURRENT_TIMESTAMP WHEN $6::text = 'active' THEN NULL ELSE postponed_at END,
          postponed_until = CASE WHEN $6::text = 'postponed' AND $18::varchar <> '' THEN $18::varchar WHEN $6::text = 'active' THEN NULL ELSE postponed_until END,
          archived_at = CASE WHEN $6::text = 'archived' THEN CURRENT_TIMESTAMP WHEN $6::text = 'active' THEN NULL ELSE archived_at END
         WHERE id = $1 AND deleted_at IS NULL
         RETURNING id, title, description, category, priority, status, due_date, due_time,
                   postponed_at, postponed_until, completed_at, archived_at,
                   has_attachment, attachment_urls, has_reminder, has_comments, progress, assigned_to, notes,
                   created_at, updated_at`,
        [
          id,
          String(title).trim(),
          description != null ? String(description) : null,
          category != null && String(category).trim() !== "" ? String(category).trim() : null,
          priority != null ? String(priority) : "medium",
          newStatus ?? null,
          dueDate != null && String(dueDate).trim() !== "" ? String(dueDate).trim() : null,
          dueTime != null && String(dueTime).trim() !== "" ? String(dueTime).trim() : null,
          Boolean(reminder),
          reminderTime != null ? String(reminderTime) : null,
          reminderPreset != null ? String(reminderPreset) : null,
          Boolean(recurring),
          recurringType != null && String(recurringType).trim() !== "" ? String(recurringType) : null,
          Boolean(shared),
          assignedTo != null && String(assignedTo).trim() !== "" ? String(assignedTo).trim() : null,
          notes != null && String(notes).trim() !== "" ? String(notes).trim() : null,
          Boolean(reminder),
          postponedUntilVal,
          urls != null ? urls.length > 0 : null,
          urls != null ? JSON.stringify(urls) : null,
        ]
      );
      const row = result.rows[0];
      if (!row) {
        return NextResponse.json({ ok: false, error: "المهمة غير موجودة" }, { status: 404 });
      }

      const task = mapRowToTask({
        id: String(row.id),
        title: String(row.title),
        description: row.description != null ? String(row.description) : null,
        category: row.category != null ? String(row.category) : null,
        priority: String(row.priority),
        status: String(row.status),
        due_date: row.due_date != null ? String(row.due_date) : null,
        due_time: row.due_time != null ? String(row.due_time) : null,
        postponed_until: row.postponed_until != null ? String(row.postponed_until) : null,
        has_attachment: Boolean(row.has_attachment),
        has_reminder: Boolean(row.has_reminder),
        has_comments: Boolean(row.has_comments),
        progress: row.progress != null ? Number(row.progress) : null,
        assigned_to: row.assigned_to != null ? String(row.assigned_to) : null,
        notes: row.notes != null ? String(row.notes) : null,
        attachment_urls: row.attachment_urls,
        created_at: row.created_at,
        updated_at: row.updated_at,
        completed_at: row.completed_at,
        postponed_at: row.postponed_at,
        archived_at: row.archived_at,
      });

      await ensureNotificationsTable(client);
      const recipients = await getTaskRecipientIds(client, id, currentUserId);
      const taskTitle = row.title ? `«${String(row.title)}»` : "مهمة";
      const notifType = newStatus === "postponed" ? "task_postponed" : newStatus === "completed" ? "task_completed" : "task_updated";
      const notifTitle =
        notifType === "task_postponed" ? "تم تأجيل المهمة"
        : notifType === "task_completed" ? "تم إكمال المهمة"
        : "تم تحديث المهمة";
      if (recipients.length > 0) {
        for (const recipientId of recipients) {
          await createImmediateNotification(client, {
            userId: recipientId,
            actorId: currentUserId,
            type: notifType,
            title: notifTitle,
            body: taskTitle,
            entityType: "task",
            entityId: id,
          });
        }
      }

      const hasDue = row.due_date && String(row.due_date).trim();
      const hasReminder = Boolean(reminder);
      if (hasDue && hasReminder && currentUserId && newStatus !== "completed" && newStatus !== "archived") {
        const reminderMinutes = getReminderMinutes(
          row.category != null ? String(row.category) : null,
          reminderTime != null ? Number(reminderTime) : null
        );
        await scheduleTaskReminders(client, {
          taskId: id,
          userId: currentUserId,
          title: String(row.title),
          dueDate: String(row.due_date),
          dueTime: row.due_time != null ? String(row.due_time) : null,
          reminderMinutes,
          remindAtDue: true,
        });
      }

      return NextResponse.json({ ok: true, task });
    } finally {
      client.release();
    }
  } catch (e) {
    console.error("PATCH /api/tasks/[id]", e);
    return NextResponse.json({ ok: false, error: "فشل تحديث المهمة" }, { status: 500 });
  }
}
