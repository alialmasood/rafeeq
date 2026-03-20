/**
 * منطق إنشاء الإشعارات وقراءة المستلمين.
 * منفصل عن الـ API لسهولة الصيانة والتوسع.
 */

import type { NotificationType } from "./notifications-db";

export type { NotificationType };

/** تذكير افتراضي بالدقائق حسب نوع المهمة */
export const DEFAULT_REMINDER_MINUTES: Record<string, number> = {
  اجتماع: 120,
  اجتماعات: 120,
  موعد: 60,
  مهمة: 30,
}

/** إنشاء إشعار فوري (يُعرض فوراً: sent_at = now) */
export async function createImmediateNotification(
  client: { query: (q: string, p?: unknown[]) => Promise<unknown> },
  payload: {
    userId: string;
    actorId?: string | null;
    type: NotificationType;
    title: string;
    body?: string | null;
    entityType?: string;
    entityId?: string | null;
  }
) {
  const {
    userId,
    actorId,
    type,
    title,
    body = null,
    entityType = "task",
    entityId = null,
  } = payload;
  await client.query(
    `INSERT INTO notifications (user_id, actor_id, type, title, body, entity_type, entity_id, sent_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, CURRENT_TIMESTAMP)`,
    [userId, actorId ?? null, type, title, body, entityType, entityId]
  );
}

/** إنشاء إشعار مجدول (يُفعّل لاحقاً عبر الـ processor) */
export async function createScheduledNotification(
  client: { query: (q: string, p?: unknown[]) => Promise<unknown> },
  payload: {
    userId: string;
    type: NotificationType;
    title: string;
    body?: string | null;
    entityType?: string;
    entityId?: string | null;
    scheduledFor: string;
  }
) {
  const {
    userId,
    type,
    title,
    body = null,
    entityType = "task",
    entityId = null,
    scheduledFor,
  } = payload;
  await client.query(
    `INSERT INTO notifications (user_id, type, title, body, entity_type, entity_id, scheduled_for)
     VALUES ($1, $2, $3, $4, $5, $6, $7::timestamp)`,
    [userId, type, title, body, entityType, entityId, scheduledFor]
  );
}

/** جلب مستلمي المهمة (مالك + مشاركين) مع استبعاد من نفذ الإجراء */
export async function getTaskRecipientIds(
  client: { query: (q: string, p?: unknown[]) => Promise<{ rows: { user_id: string }[] }> },
  taskId: string,
  excludeActorId: string | null
): Promise<string[]> {
  const owner = await client.query(
    `SELECT user_id FROM tasks WHERE id = $1 AND user_id IS NOT NULL`,
    [taskId]
  );
  const shared = await client.query(
    `SELECT user_id FROM task_shared_with WHERE task_id = $1`,
    [taskId]
  );
  const ids = new Set<string>();
  for (const r of (owner.rows as { user_id: string }[]) || []) {
    if (r.user_id && r.user_id !== excludeActorId) ids.add(r.user_id);
  }
  for (const r of (shared.rows as { user_id: string }[]) || []) {
    if (r.user_id && r.user_id !== excludeActorId) ids.add(r.user_id);
  }
  return Array.from(ids);
}

/** حساب وقت التذكير: تاريخ ووقت المهمة ناقص دقائق */
export function getScheduledForISO(dueDate: string, dueTime: string | null, minutesBefore: number): string {
  const dateStr = dueDate.trim();
  const timeStr = (dueTime || "09:00").trim();
  const [h = 9, m = 0] = timeStr.split(":").map(Number);
  const d = new Date(`${dateStr}T${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:00`);
  d.setMinutes(d.getMinutes() - minutesBefore);
  return d.toISOString();
}

/** دقائق التذكير: من الطلب أو حسب نوع المهمة */
export function getReminderMinutes(category?: string | null, fromRequest?: number | string | null): number {
  if (fromRequest != null) {
    const n = typeof fromRequest === "string" ? parseInt(fromRequest, 10) : fromRequest;
    if (!Number.isNaN(n) && n >= 0) return Math.min(10080, n); // حد أقصى أسبوع
  }
  const key = (category || "").trim();
  return DEFAULT_REMINDER_MINUTES[key] ?? DEFAULT_REMINDER_MINUTES["مهمة"] ?? 30;
}

/** حذف الإشعارات المجدولة غير المُرسلة لنفس المهمة (قبل إعادة جدولة) */
export async function clearUnsentScheduledForTask(
  client: { query: (q: string, p?: unknown[]) => Promise<unknown> },
  taskId: string
) {
  await client.query(
    `DELETE FROM notifications WHERE entity_type = 'task' AND entity_id = $1 AND type IN ('task_reminder','task_due') AND sent_at IS NULL`,
    [taskId]
  );
}

/** جدولة إشعار تذكير + إشعار «حان الموعد» للمهمة (للمالك فقط) */
export async function scheduleTaskReminders(
  client: { query: (q: string, p?: unknown[]) => Promise<unknown> },
  opts: {
    taskId: string;
    userId: string;
    title: string;
    dueDate: string;
    dueTime?: string | null;
    reminderMinutes: number;
    remindAtDue?: boolean;
  }
) {
  const { taskId, userId, title, dueDate, dueTime, reminderMinutes, remindAtDue = true } = opts;
  await clearUnsentScheduledForTask(client, taskId);

  if (reminderMinutes > 0) {
    const scheduledForReminder = getScheduledForISO(dueDate, dueTime ?? null, reminderMinutes);
    await createScheduledNotification(client, {
      userId,
      type: "task_reminder",
      title: "تذكير بمهمة",
      body: title ? `«${title}» — بعد ${reminderMinutes} دقيقة` : null,
      entityType: "task",
      entityId: taskId,
      scheduledFor: scheduledForReminder,
    });
  }

  if (remindAtDue) {
    const scheduledForDue = getScheduledForISO(dueDate, dueTime ?? null, 0);
    await createScheduledNotification(client, {
      userId,
      type: "task_due",
      title: "حان الآن موعد المهمة",
      body: title ? `«${title}»` : null,
      entityType: "task",
      entityId: taskId,
      scheduledFor: scheduledForDue,
    });
  }
}
