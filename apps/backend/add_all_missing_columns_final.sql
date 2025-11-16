-- Add all missing columns for database maintenance functionality
DO $$
BEGIN
    -- DataQualityViolation columns
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'DataQualityViolation' AND column_name = 'rowCount'
    ) THEN
        ALTER TABLE "DataQualityViolation" ADD COLUMN "rowCount" INTEGER DEFAULT 0;
        RAISE NOTICE 'Added rowCount column to DataQualityViolation';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'DataQualityViolation' AND column_name = 'sample'
    ) THEN
        ALTER TABLE "DataQualityViolation" ADD COLUMN "sample" JSONB;
        RAISE NOTICE 'Added sample column to DataQualityViolation';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'DataQualityViolation' AND column_name = 'resolvedBy'
    ) THEN
        ALTER TABLE "DataQualityViolation" ADD COLUMN "resolvedBy" TEXT;
        RAISE NOTICE 'Added resolvedBy column to DataQualityViolation';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'DataQualityViolation' AND column_name = 'notes'
    ) THEN
        ALTER TABLE "DataQualityViolation" ADD COLUMN "notes" TEXT;
        RAISE NOTICE 'Added notes column to DataQualityViolation';
    END IF;

    -- ArchiveRun columns
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'ArchiveRun' AND column_name = 'processedRows'
    ) THEN
        ALTER TABLE "ArchiveRun" ADD COLUMN "processedRows" INTEGER;
        RAISE NOTICE 'Added processedRows column to ArchiveRun';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'ArchiveRun' AND column_name = 'transferredBytes'
    ) THEN
        ALTER TABLE "ArchiveRun" ADD COLUMN "transferredBytes" INTEGER;
        RAISE NOTICE 'Added transferredBytes column to ArchiveRun';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'ArchiveRun' AND column_name = 'notes'
    ) THEN
        ALTER TABLE "ArchiveRun" ADD COLUMN "notes" TEXT;
        RAISE NOTICE 'Added notes column to ArchiveRun';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'ArchiveRun' AND column_name = 'errorMessage'
    ) THEN
        ALTER TABLE "ArchiveRun" ADD COLUMN "errorMessage" TEXT;
        RAISE NOTICE 'Added errorMessage column to ArchiveRun';
    END IF;

    -- IndexInsight columns
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'IndexInsight' AND column_name = 'issueType'
    ) THEN
        ALTER TABLE "IndexInsight" ADD COLUMN "issueType" TEXT;
        RAISE NOTICE 'Added issueType column to IndexInsight';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'IndexInsight' AND column_name = 'notes'
    ) THEN
        ALTER TABLE "IndexInsight" ADD COLUMN "notes" TEXT;
        RAISE NOTICE 'Added notes column to IndexInsight';
    END IF;

    -- AuditEvent columns
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'AuditEvent' AND column_name = 'beforeData'
    ) THEN
        ALTER TABLE "AuditEvent" ADD COLUMN "beforeData" JSONB;
        RAISE NOTICE 'Added beforeData column to AuditEvent';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'AuditEvent' AND column_name = 'afterData'
    ) THEN
        ALTER TABLE "AuditEvent" ADD COLUMN "afterData" JSONB;
        RAISE NOTICE 'Added afterData column to AuditEvent';
    END IF;

END $$;