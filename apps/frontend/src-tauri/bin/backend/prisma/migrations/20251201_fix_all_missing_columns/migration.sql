-- Fix all missing columns in DatabaseBackupRun table
ALTER TABLE "DatabaseBackupRun" 
ADD COLUMN IF NOT EXISTS "durationMs" INTEGER,
ADD COLUMN IF NOT EXISTS "sizeBytes" INTEGER,
ADD COLUMN IF NOT EXISTS "artifactUri" TEXT,
ADD COLUMN IF NOT EXISTS "checksum" TEXT,
ADD COLUMN IF NOT EXISTS "failureReason" TEXT;

-- Update existing rows to have default values
UPDATE "DatabaseBackupRun" SET 
"durationMs" = 0, 
"sizeBytes" = 0,
"artifactUri" = '',
"checksum" = '',
"failureReason" = '' 
WHERE "durationMs" IS NULL;
