-- إنشاء جدول المهام (شغّل هذا الملف على قاعدة PostgreSQL إذا لم يكن الجدول موجوداً)
--
-- من سطر الأوامر (استبدل connection string بقيمتك):
--   psql "postgresql://user:pass@host:5432/dbname" -f prisma/create_tasks_table.sql
--
-- أو من بيئة تحتوي على DATABASE_URL:
--   psql $env:DATABASE_URL -f prisma/create_tasks_table.sql

CREATE TABLE IF NOT EXISTS tasks (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID,
  title           VARCHAR(500) NOT NULL,
  description     TEXT,
  category        VARCHAR(100),
  priority        VARCHAR(20) NOT NULL DEFAULT 'medium',
  status          VARCHAR(20) NOT NULL DEFAULT 'new',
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
  has_reminder    BOOLEAN NOT NULL DEFAULT false,
  has_comments    BOOLEAN NOT NULL DEFAULT false,
  progress        INTEGER,
  created_at      TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
