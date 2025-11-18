-- Add missing columns to DatabaseBackupRun table (excluding durationMs which was already added)
ALTER TABLE "DatabaseBackupRun" 
ADD COLUMN IF NOT EXISTS "sizeBytes" INTEGER,
ADD COLUMN IF NOT EXISTS "artifactUri" TEXT,
ADD COLUMN IF NOT EXISTS "checksum" TEXT,
ADD COLUMN IF NOT EXISTS "failureReason" TEXT;

-- Update existing rows to have default values
UPDATE "DatabaseBackupRun" SET 
"sizeBytes" = 0,
"artifactUri" = '',
"checksum" = '',
"failureReason" = '' 
WHERE "sizeBytes" IS NULL;
