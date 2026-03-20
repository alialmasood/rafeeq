/**
 * ضمان وجود جدول المهام وأعمدة دورة الحالة.
 * يُستدعى من GET/POST /api/tasks و من PATCH/DELETE /api/tasks/[id] لتجنب خطأ 500 عند عدم تشغيل الـ migration.
 */

export async function ensureTasksTable(client: { query: (q: string) => Promise<unknown> }) {
  await client.query(`
    CREATE TABLE IF NOT EXISTS tasks (
      id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      user_id         UUID,
      title           VARCHAR(500) NOT NULL,
      description     TEXT,
      category        VARCHAR(100),
      priority        VARCHAR(20) NOT NULL DEFAULT 'medium',
      status          VARCHAR(20) NOT NULL DEFAULT 'active',
      due_date        VARCHAR(10),
      due_time        VARCHAR(10),
      reminder        BOOLEAN NOT NULL DEFAULT false,
      reminder_time   VARCHAR(20),
      reminder_preset VARCHAR(20),
      recurring       BOOLEAN NOT NULL DEFAULT false,
      recurring_type  VARCHAR(20),
      shared          BOOLEAN NOT NULL DEFAULT false,
      assigned_to     VARCHAR(255),
      notes           TEXT,
      has_attachment  BOOLEAN NOT NULL DEFAULT false,
      attachment_urls TEXT,
      has_reminder    BOOLEAN NOT NULL DEFAULT false,
      has_comments    BOOLEAN NOT NULL DEFAULT false,
      progress        INTEGER,
      created_at      TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at      TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      completed_at    TIMESTAMP(6),
      postponed_at    TIMESTAMP(6),
      postponed_until VARCHAR(10),
      archived_at     TIMESTAMP(6),
      deleted_at      TIMESTAMP(6)
    )
  `);
  await runTaskLifecycleMigration(client);
}

export async function runTaskLifecycleMigration(client: { query: (q: string) => Promise<unknown> }) {
  await client.query(`
    DO $$
    BEGIN
      IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = current_schema() AND table_name = 'tasks' AND column_name = 'completed_at') THEN
        ALTER TABLE tasks ADD COLUMN completed_at TIMESTAMP(6);
      END IF;
      IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = current_schema() AND table_name = 'tasks' AND column_name = 'postponed_at') THEN
        ALTER TABLE tasks ADD COLUMN postponed_at TIMESTAMP(6);
      END IF;
      IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = current_schema() AND table_name = 'tasks' AND column_name = 'postponed_until') THEN
        ALTER TABLE tasks ADD COLUMN postponed_until VARCHAR(10);
      END IF;
      IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = current_schema() AND table_name = 'tasks' AND column_name = 'archived_at') THEN
        ALTER TABLE tasks ADD COLUMN archived_at TIMESTAMP(6);
      END IF;
      IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = current_schema() AND table_name = 'tasks' AND column_name = 'deleted_at') THEN
        ALTER TABLE tasks ADD COLUMN deleted_at TIMESTAMP(6);
      END IF;
      IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = current_schema() AND table_name = 'tasks' AND column_name = 'attachment_urls') THEN
        ALTER TABLE tasks ADD COLUMN attachment_urls TEXT;
      END IF;
    END $$
  `);
  await client.query(`
    UPDATE tasks SET status = 'active' WHERE status IN ('new', 'in_progress', 'pending');
    UPDATE tasks SET completed_at = updated_at WHERE status = 'completed' AND completed_at IS NULL;
  `);
}
