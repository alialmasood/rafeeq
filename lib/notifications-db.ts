/**
 * جدول الإشعارات الموحد — مركز إشعارات رفيق.
 * يدعم الإشعارات الفورية والمجدولة (تذكيرات).
 */

export type NotificationType =
  | "task_reminder"
  | "task_due"
  | "task_assigned"
  | "task_shared"
  | "task_updated"
  | "task_postponed"
  | "task_completed"
  | "task_message";

export async function ensureNotificationsTable(client: { query: (q: string) => Promise<unknown> }) {
  await client.query(`
    CREATE TABLE IF NOT EXISTS notifications (
      id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      user_id      UUID NOT NULL,
      actor_id     UUID,
      type         VARCHAR(50) NOT NULL,
      title        VARCHAR(500) NOT NULL,
      body         TEXT,
      entity_type  VARCHAR(50) NOT NULL DEFAULT 'task',
      entity_id    UUID,
      is_read      BOOLEAN NOT NULL DEFAULT FALSE,
      read_at      TIMESTAMP(6),
      created_at   TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      scheduled_for TIMESTAMP(6),
      sent_at      TIMESTAMP(6)
    )
  `);
  await client.query(`
    CREATE INDEX IF NOT EXISTS idx_notifications_user_sent
    ON notifications(user_id, sent_at) WHERE sent_at IS NOT NULL
  `);
  await client.query(`
    CREATE INDEX IF NOT EXISTS idx_notifications_scheduled
    ON notifications(scheduled_for) WHERE sent_at IS NULL AND scheduled_for IS NOT NULL
  `);
}
