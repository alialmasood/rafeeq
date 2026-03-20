import { NextResponse } from "next/server";
import { dbPool } from "@/lib/db";
import { getTimeGroup, getTaskDateDisplay } from "@/lib/tasks";
import type { TimeGroupId } from "@/lib/tasks";
import type { TaskStatus } from "@/lib/tasks";
import { ensureTasksTable } from "@/lib/tasks-db";
import { ensureTaskSharedWithTable } from "@/lib/shared-tasks-db";
import { ensureNotificationsTable } from "@/lib/notifications-db";
import { getReminderMinutes, scheduleTaskReminders } from "@/lib/notifications";

/** شكل المهمة كما يتوقعه الواجهة (TaskItem) — دورة حياة بدون حذف فعلي */
export interface TaskResponse {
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
  reminder?: boolean;
  reminderPreset?: string;
  recurring?: boolean;
  recurringType?: string;
  assignedTo?: string | null;
  attachmentUrls?: string[];
  /** المهمة مشاركة مع المستخدم الحالي */
  sharedWithMe?: boolean;
  /** اسم من شارك المهمة (مالك المهمة) */
  sharedBy?: string | null;
}

const VALID_STATUSES: TaskStatus[] = ["active", "completed", "postponed", "archived"];
function normalizeStatus(s: string): TaskStatus {
  if (VALID_STATUSES.includes(s as TaskStatus)) return s as TaskStatus;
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

/** GET: جلب مهام المستخدم الحالي فقط (التي أنشأها أو المُشاركة معه). يتطلب X-User-Id. */
export async function GET(request: Request) {
  try {
    const currentUserId = request.headers.get("X-User-Id")?.trim();
    const client = await dbPool.connect();
    try {
      await ensureTasksTable(client);
      await ensureTaskSharedWithTable(client);

      if (!currentUserId) {
        return NextResponse.json({ ok: true, tasks: [] });
      }

      const result = await client.query(
        `SELECT t.id, t.title, t.description, t.category, t.priority, t.status, t.due_date, t.due_time,
                t.postponed_at, t.postponed_until, t.completed_at, t.archived_at,
                t.has_attachment, t.has_reminder, t.has_comments, t.progress, t.assigned_to, t.notes,
                t.attachment_urls, t.created_at, t.updated_at, t.user_id
         FROM tasks t
         WHERE t.deleted_at IS NULL
           AND (t.user_id = $1 OR t.id IN (SELECT task_id FROM task_shared_with WHERE user_id = $1))
         ORDER BY t.due_date ASC NULLS LAST, t.due_time ASC NULLS LAST, t.created_at DESC`,
        [currentUserId]
      );
      const tasks: TaskResponse[] = result.rows.map((r: Record<string, unknown>) =>
        mapRowToTask({
          id: String(r.id),
          title: String(r.title),
          description: r.description != null ? String(r.description) : null,
          category: r.category != null ? String(r.category) : null,
          priority: String(r.priority),
          status: String(r.status),
          due_date: r.due_date != null ? String(r.due_date) : null,
          due_time: r.due_time != null ? String(r.due_time) : null,
          postponed_until: r.postponed_until != null ? String(r.postponed_until) : null,
          has_attachment: Boolean(r.has_attachment),
          has_reminder: Boolean(r.has_reminder),
          has_comments: Boolean(r.has_comments),
          progress: r.progress != null ? Number(r.progress) : null,
          assigned_to: r.assigned_to != null ? String(r.assigned_to) : null,
          notes: r.notes != null ? String(r.notes) : null,
          attachment_urls: r.attachment_urls,
          created_at: r.created_at,
          updated_at: r.updated_at,
          completed_at: r.completed_at,
          postponed_at: r.postponed_at,
          archived_at: r.archived_at,
        })
      );

      if (currentUserId) {
        const sharedResult = await client.query(
          `SELECT tsw.task_id, u.full_name
           FROM task_shared_with tsw
           JOIN tasks t ON t.id = tsw.task_id
           LEFT JOIN users u ON u.id = t.user_id
           WHERE tsw.user_id = $1`,
          [currentUserId]
        );
        const sharedByMap = new Map<string, string>();
        for (const row of sharedResult.rows as { task_id: string; full_name: string | null }[]) {
          sharedByMap.set(row.task_id, row.full_name ?? "مالك المهمة");
        }
        for (const task of tasks) {
          const sharedBy = sharedByMap.get(task.id);
          if (sharedBy) {
            task.sharedWithMe = true;
            task.sharedBy = sharedBy;
          }
        }
      }

      return NextResponse.json({ ok: true, tasks });
    } finally {
      client.release();
    }
  } catch (e) {
    console.error("GET /api/tasks", e);
    return NextResponse.json({ ok: false, error: "فشل جلب المهام" }, { status: 500 });
  }
}

/** POST: إنشاء مهمة جديدة من بيانات الفورم. تُربط المهمة بالمستخدم الحالي (X-User-Id). */
export async function POST(request: Request) {
  try {
    const currentUserId = request.headers.get("X-User-Id")?.trim() || null;
    const body = await request.json();
    const {
      title,
      description,
      category,
      priority,
      status,
      dueDate,
      dueTime,
      reminder,
      reminderTime,
      reminderPreset,
      recurring,
      recurringType,
      shared,
      assignedTo,
      notes,
      attachmentUrls,
      clientCreatedAt,
    } = body as Record<string, unknown>;
    const createdAtRaw =
      typeof clientCreatedAt === "string" && clientCreatedAt.trim() ? clientCreatedAt.trim() : null;
    const createdAt =
      createdAtRaw && !Number.isNaN(new Date(createdAtRaw).getTime())
        ? new Date(createdAtRaw).toISOString()
        : new Date().toISOString();
    const urls = Array.isArray(attachmentUrls) && attachmentUrls.every((x): x is string => typeof x === "string")
      ? attachmentUrls
      : [];
    const hasAttachment = urls.length > 0;
    const attachmentUrlsJson = hasAttachment ? JSON.stringify(urls) : null;

    if (!title || typeof title !== "string" || !title.trim()) {
      return NextResponse.json({ ok: false, error: "عنوان المهمة مطلوب" }, { status: 400 });
    }

    const { randomUUID } = await import("crypto");
    const id = randomUUID();

    const client = await dbPool.connect();
    try {
      await ensureTasksTable(client);
      await client.query(
        `INSERT INTO tasks (
          id, user_id, title, description, category, priority, status,
          due_date, due_time, reminder, reminder_time, reminder_preset,
          recurring, recurring_type, shared, assigned_to, notes,
          has_attachment, attachment_urls, has_reminder, has_comments, created_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22)`,
        [
          id,
          currentUserId,
          String(title).trim(),
          description != null ? String(description) : null,
          category != null && String(category).trim() !== "" ? String(category).trim() : null,
          priority != null ? String(priority) : "medium",
          status != null && ["active", "completed", "postponed", "archived"].includes(String(status)) ? String(status) : "active",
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
          hasAttachment,
          attachmentUrlsJson,
          Boolean(reminder),
          false,
          createdAt,
        ]
      );

      if (currentUserId && dueDate && String(dueDate).trim() && Boolean(reminder)) {
        await ensureNotificationsTable(client);
        const reminderMinutes = getReminderMinutes(
          category != null ? String(category) : null,
          reminderTime != null ? Number(reminderTime) : null
        );
        await scheduleTaskReminders(client, {
          taskId: id,
          userId: currentUserId,
          title: String(title).trim(),
          dueDate: String(dueDate).trim(),
          dueTime: dueTime != null ? String(dueTime) : null,
          reminderMinutes,
          remindAtDue: true,
        });
      }

      const result = await client.query(
        `SELECT id, title, description, category, priority, status, due_date, due_time,
                postponed_at, postponed_until, completed_at, archived_at,
                has_attachment, attachment_urls, has_reminder, has_comments, progress, assigned_to, notes,
                created_at, updated_at
         FROM tasks WHERE id = $1`,
        [id]
      );
      const row = result.rows[0];
      if (!row) {
        return NextResponse.json({ ok: false, error: "لم يتم إنشاء المهمة" }, { status: 500 });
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

      return NextResponse.json({ ok: true, task });
    } finally {
      client.release();
    }
  } catch (e) {
    console.error("POST /api/tasks", e);
    return NextResponse.json({ ok: false, error: "فشل إنشاء المهمة" }, { status: 500 });
  }
}
