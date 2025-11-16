-- Add all potentially missing columns to various tables

-- DataQualityViolation table
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'DataQualityViolation' AND column_name = 'rowCount'
    ) THEN
        ALTER TABLE "DataQualityViolation" ADD COLUMN "rowCount" INTEGER DEFAULT 0;
        UPDATE "DataQualityViolation" SET "rowCount" = 0 WHERE "rowCount" IS NULL;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'DataQualityViolation' AND column_name = 'sample'
    ) THEN
        ALTER TABLE "DataQualityViolation" ADD COLUMN "sample" JSONB;
    END IF;
END $$;

-- DataQualityRule table  
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'DataQualityRule' AND column_name = 'tags'
    ) THEN
        ALTER TABLE "DataQualityRule" ADD COLUMN "tags" TEXT[] DEFAULT '{}';
        UPDATE "DataQualityRule" SET "tags" = '{}' WHERE "tags" IS NULL;
    END IF;
END $$;

-- ArchiveRun table
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'ArchiveRun' AND column_name = 'processedRows'
    ) THEN
        ALTER TABLE "ArchiveRun" ADD COLUMN "processedRows" INTEGER;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'ArchiveRun' AND column_name = 'transferredBytes'
    ) THEN
        ALTER TABLE "ArchiveRun" ADD COLUMN "transferredBytes" INTEGER;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'ArchiveRun' AND column_name = 'notes'
    ) THEN
        ALTER TABLE "ArchiveRun" ADD COLUMN "notes" TEXT;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'ArchiveRun' AND column_name = 'errorMessage'
    ) THEN
        ALTER TABLE "ArchiveRun" ADD COLUMN "errorMessage" TEXT;
    END IF;
END $$;

-- ArchivePolicy table
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'ArchivePolicy' AND column_name = 'scope'
    ) THEN
        ALTER TABLE "ArchivePolicy" ADD COLUMN "scope" JSONB;
    END IF;
END $$;

-- AuditEvent table
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'AuditEvent' AND column_name = 'beforeData'
    ) THEN
        ALTER TABLE "AuditEvent" ADD COLUMN "beforeData" JSONB;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'AuditEvent' AND column_name = 'afterData'
    ) THEN
        ALTER TABLE "AuditEvent" ADD COLUMN "afterData" JSONB;
    END IF;
END $$;