-- Add missing columns to DatabaseBackupRun table
DO $$
BEGIN
    -- Add sizeBytes column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'DatabaseBackupRun' AND column_name = 'sizeBytes'
    ) THEN
        ALTER TABLE "DatabaseBackupRun" ADD COLUMN "sizeBytes" INTEGER;
        UPDATE "DatabaseBackupRun" SET "sizeBytes" = 0 WHERE "sizeBytes" IS NULL;
    END IF;

    -- Add artifactUri column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'DatabaseBackupRun' AND column_name = 'artifactUri'
    ) THEN
        ALTER TABLE "DatabaseBackupRun" ADD COLUMN "artifactUri" TEXT;
        UPDATE "DatabaseBackupRun" SET "artifactUri" = '' WHERE "artifactUri" IS NULL;
    END IF;

    -- Add checksum column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'DatabaseBackupRun' AND column_name = 'checksum'
    ) THEN
        ALTER TABLE "DatabaseBackupRun" ADD COLUMN "checksum" TEXT;
        UPDATE "DatabaseBackupRun" SET "checksum" = '' WHERE "checksum" IS NULL;
    END IF;

    -- Add failureReason column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'DatabaseBackupRun' AND column_name = 'failureReason'
    ) THEN
        ALTER TABLE "DatabaseBackupRun" ADD COLUMN "failureReason" TEXT;
        UPDATE "DatabaseBackupRun" SET "failureReason" = '' WHERE "failureReason" IS NULL;
    END IF;
END $$;