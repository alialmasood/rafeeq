/**
 * جداول مشاركة المهام وتحديثات المتابعة.
 * task_shared_with: مهمة مُشاركة مع مستخدم (واحد أو أكثر).
 * task_updates: تحديثات "أين وصلت المهمة" من المالك أو المشارك.
 */

export async function ensureTaskSharedWithTable(client: { query: (q: string) => Promise<unknown> }) {
  await client.query(`
    CREATE TABLE IF NOT EXISTS task_shared_with (
      task_id   UUID NOT NULL,
      user_id   UUID NOT NULL,
      shared_by_user_id UUID NOT NULL,
      created_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (task_id, user_id)
    )
  `);
}

export async function ensureTaskUpdatesTable(client: { query: (q: string) => Promise<unknown> }) {
  await client.query(`
    CREATE TABLE IF NOT EXISTS task_updates (
      id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      task_id    UUID NOT NULL,
      user_id    UUID NOT NULL,
      content    TEXT NOT NULL,
      created_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);
}
