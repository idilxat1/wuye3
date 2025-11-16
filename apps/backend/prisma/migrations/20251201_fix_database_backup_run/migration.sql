-- Fix DatabaseBackupRun table - add missing durationMs column
ALTER TABLE "DatabaseBackupRun" ADD COLUMN IF NOT EXISTS "durationMs" INTEGER;

-- Update existing rows to have a default value
UPDATE "DatabaseBackupRun" SET "durationMs" = 0 WHERE "durationMs" IS NULL;
