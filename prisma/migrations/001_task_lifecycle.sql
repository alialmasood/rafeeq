-- Migration: Task Status Lifecycle (no hard delete)
-- Run once on existing DB. New installs get full schema from ensureTasksTable.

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
END $$;

-- Map legacy status to new: new, in_progress, pending -> active; completed stays
UPDATE tasks SET status = 'active' WHERE status IN ('new', 'in_progress', 'pending');
UPDATE tasks SET completed_at = updated_at WHERE status = 'completed' AND completed_at IS NULL;
