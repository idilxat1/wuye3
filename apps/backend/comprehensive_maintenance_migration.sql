-- Comprehensive migration to add all missing maintenance-related columns
DO $$
BEGIN
    -- DatabaseBackupPlan columns
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'DatabaseBackupPlan' AND column_name = 'name'
    ) THEN
        ALTER TABLE "DatabaseBackupPlan" ADD COLUMN "name" TEXT;
        RAISE NOTICE 'Added name column to DatabaseBackupPlan';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'DatabaseBackupPlan' AND column_name = 'type'
    ) THEN
        ALTER TABLE "DatabaseBackupPlan" ADD COLUMN "type" TEXT;
        RAISE NOTICE 'Added type column to DatabaseBackupPlan';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'DatabaseBackupPlan' AND column_name = 'scheduleCron'
    ) THEN
        ALTER TABLE "DatabaseBackupPlan" ADD COLUMN "scheduleCron" TEXT;
        RAISE NOTICE 'Added scheduleCron column to DatabaseBackupPlan';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'DatabaseBackupPlan' AND column_name = 'retentionDays'
    ) THEN
        ALTER TABLE "DatabaseBackupPlan" ADD COLUMN "retentionDays" INTEGER DEFAULT 30;
        RAISE NOTICE 'Added retentionDays column to DatabaseBackupPlan';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'DatabaseBackupPlan' AND column_name = 'storageEndpoint'
    ) THEN
        ALTER TABLE "DatabaseBackupPlan" ADD COLUMN "storageEndpoint" TEXT;
        RAISE NOTICE 'Added storageEndpoint column to DatabaseBackupPlan';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'DatabaseBackupPlan' AND column_name = 'storageRegion'
    ) THEN
        ALTER TABLE "DatabaseBackupPlan" ADD COLUMN "storageRegion" TEXT;
        RAISE NOTICE 'Added storageRegion column to DatabaseBackupPlan';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'DatabaseBackupPlan' AND column_name = 'status'
    ) THEN
        ALTER TABLE "DatabaseBackupPlan" ADD COLUMN "status" TEXT;
        RAISE NOTICE 'Added status column to DatabaseBackupPlan';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'DatabaseBackupPlan' AND column_name = 'lastRunAt'
    ) THEN
        ALTER TABLE "DatabaseBackupPlan" ADD COLUMN "lastRunAt" TIMESTAMP;
        RAISE NOTICE 'Added lastRunAt column to DatabaseBackupPlan';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'DatabaseBackupPlan' AND column_name = 'nextRunAt'
    ) THEN
        ALTER TABLE "DatabaseBackupPlan" ADD COLUMN "nextRunAt" TIMESTAMP;
        RAISE NOTICE 'Added nextRunAt column to DatabaseBackupPlan';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'DatabaseBackupPlan' AND column_name = 'lastOutcome'
    ) THEN
        ALTER TABLE "DatabaseBackupPlan" ADD COLUMN "lastOutcome" TEXT;
        RAISE NOTICE 'Added lastOutcome column to DatabaseBackupPlan';
    END IF;

    -- DatabaseBackupRun columns
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'DatabaseBackupRun' AND column_name = 'planId'
    ) THEN
        ALTER TABLE "DatabaseBackupRun" ADD COLUMN "planId" TEXT;
        RAISE NOTICE 'Added planId column to DatabaseBackupRun';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'DatabaseBackupRun' AND column_name = 'status'
    ) THEN
        ALTER TABLE "DatabaseBackupRun" ADD COLUMN "status" TEXT;
        RAISE NOTICE 'Added status column to DatabaseBackupRun';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'DatabaseBackupRun' AND column_name = 'startedAt'
    ) THEN
        ALTER TABLE "DatabaseBackupRun" ADD COLUMN "startedAt" TIMESTAMP DEFAULT NOW();
        RAISE NOTICE 'Added startedAt column to DatabaseBackupRun';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'DatabaseBackupRun' AND column_name = 'completedAt'
    ) THEN
        ALTER TABLE "DatabaseBackupRun" ADD COLUMN "completedAt" TIMESTAMP;
        RAISE NOTICE 'Added completedAt column to DatabaseBackupRun';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'DatabaseBackupRun' AND column_name = 'durationMs'
    ) THEN
        ALTER TABLE "DatabaseBackupRun" ADD COLUMN "durationMs" INTEGER;
        RAISE NOTICE 'Added durationMs column to DatabaseBackupRun';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'DatabaseBackupRun' AND column_name = 'sizeBytes'
    ) THEN
        ALTER TABLE "DatabaseBackupRun" ADD COLUMN "sizeBytes" INTEGER;
        RAISE NOTICE 'Added sizeBytes column to DatabaseBackupRun';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'DatabaseBackupRun' AND column_name = 'artifactUri'
    ) THEN
        ALTER TABLE "DatabaseBackupRun" ADD COLUMN "artifactUri" TEXT;
        RAISE NOTICE 'Added artifactUri column to DatabaseBackupRun';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'DatabaseBackupRun' AND column_name = 'checksum'
    ) THEN
        ALTER TABLE "DatabaseBackupRun" ADD COLUMN "checksum" TEXT;
        RAISE NOTICE 'Added checksum column to DatabaseBackupRun';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'DatabaseBackupRun' AND column_name = 'failureReason'
    ) THEN
        ALTER TABLE "DatabaseBackupRun" ADD COLUMN "failureReason" TEXT;
        RAISE NOTICE 'Added failureReason column to DatabaseBackupRun';
    END IF;

    -- SchemaChange columns
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'SchemaChange' AND column_name = 'version'
    ) THEN
        ALTER TABLE "SchemaChange" ADD COLUMN "version" TEXT;
        RAISE NOTICE 'Added version column to SchemaChange';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'SchemaChange' AND column_name = 'description'
    ) THEN
        ALTER TABLE "SchemaChange" ADD COLUMN "description" TEXT;
        RAISE NOTICE 'Added description column to SchemaChange';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'SchemaChange' AND column_name = 'scriptPath'
    ) THEN
        ALTER TABLE "SchemaChange" ADD COLUMN "scriptPath" TEXT;
        RAISE NOTICE 'Added scriptPath column to SchemaChange';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'SchemaChange' AND column_name = 'checksum'
    ) THEN
        ALTER TABLE "SchemaChange" ADD COLUMN "checksum" TEXT;
        RAISE NOTICE 'Added checksum column to SchemaChange';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'SchemaChange' AND column_name = 'status'
    ) THEN
        ALTER TABLE "SchemaChange" ADD COLUMN "status" TEXT;
        RAISE NOTICE 'Added status column to SchemaChange';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'SchemaChange' AND column_name = 'breaking'
    ) THEN
        ALTER TABLE "SchemaChange" ADD COLUMN "breaking" BOOLEAN DEFAULT false;
        RAISE NOTICE 'Added breaking column to SchemaChange';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'SchemaChange' AND column_name = 'appliedBy'
    ) THEN
        ALTER TABLE "SchemaChange" ADD COLUMN "appliedBy" TEXT;
        RAISE NOTICE 'Added appliedBy column to SchemaChange';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'SchemaChange' AND column_name = 'appliedAt'
    ) THEN
        ALTER TABLE "SchemaChange" ADD COLUMN "appliedAt" TIMESTAMP;
        RAISE NOTICE 'Added appliedAt column to SchemaChange';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'SchemaChange' AND column_name = 'reviewNotes'
    ) THEN
        ALTER TABLE "SchemaChange" ADD COLUMN "reviewNotes" TEXT;
        RAISE NOTICE 'Added reviewNotes column to SchemaChange';
    END IF;

    -- DataQualityRule columns
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'DataQualityRule' AND column_name = 'category'
    ) THEN
        ALTER TABLE "DataQualityRule" ADD COLUMN "category" TEXT;
        RAISE NOTICE 'Added category column to DataQualityRule';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'DataQualityRule' AND column_name = 'severity'
    ) THEN
        ALTER TABLE "DataQualityRule" ADD COLUMN "severity" TEXT;
        RAISE NOTICE 'Added severity column to DataQualityRule';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'DataQualityRule' AND column_name = 'sqlSnippet'
    ) THEN
        ALTER TABLE "DataQualityRule" ADD COLUMN "sqlSnippet" TEXT;
        RAISE NOTICE 'Added sqlSnippet column to DataQualityRule';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'DataQualityRule' AND column_name = 'owner'
    ) THEN
        ALTER TABLE "DataQualityRule" ADD COLUMN "owner" TEXT;
        RAISE NOTICE 'Added owner column to DataQualityRule';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'DataQualityRule' AND column_name = 'tags'
    ) THEN
        ALTER TABLE "DataQualityRule" ADD COLUMN "tags" TEXT[];
        RAISE NOTICE 'Added tags column to DataQualityRule';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'DataQualityRule' AND column_name = 'lastRunAt'
    ) THEN
        ALTER TABLE "DataQualityRule" ADD COLUMN "lastRunAt" TIMESTAMP;
        RAISE NOTICE 'Added lastRunAt column to DataQualityRule';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'DataQualityRule' AND column_name = 'lastStatus'
    ) THEN
        ALTER TABLE "DataQualityRule" ADD COLUMN "lastStatus" TEXT;
        RAISE NOTICE 'Added lastStatus column to DataQualityRule';
    END IF;

    -- ArchivePolicy columns
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'ArchivePolicy' AND column_name = 'partitionField'
    ) THEN
        ALTER TABLE "ArchivePolicy" ADD COLUMN "partitionField" TEXT;
        RAISE NOTICE 'Added partitionField column to ArchivePolicy';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'ArchivePolicy' AND column_name = 'scope'
    ) THEN
        ALTER TABLE "ArchivePolicy" ADD COLUMN "scope" JSON;
        RAISE NOTICE 'Added scope column to ArchivePolicy';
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
        WHERE table_name = 'ArchiveRun' AND column_name = 'errorMessage'
    ) THEN
        ALTER TABLE "ArchiveRun" ADD COLUMN "errorMessage" TEXT;
        RAISE NOTICE 'Added errorMessage column to ArchiveRun';
    END IF;

    -- IndexInsight columns (already added some, but add missing ones)
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'IndexInsight' AND column_name = 'indexName'
    ) THEN
        ALTER TABLE "IndexInsight" ADD COLUMN "indexName" TEXT;
        RAISE NOTICE 'Added indexName column to IndexInsight';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'IndexInsight' AND column_name = 'recommendation'
    ) THEN
        ALTER TABLE "IndexInsight" ADD COLUMN "recommendation" TEXT;
        RAISE NOTICE 'Added recommendation column to IndexInsight';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'IndexInsight' AND column_name = 'notes'
    ) THEN
        ALTER TABLE "IndexInsight" ADD COLUMN "notes" TEXT;
        RAISE NOTICE 'Added notes column to IndexInsight';
    END IF;

    -- AuditEvent columns (already added some, but add missing ones)
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'AuditEvent' AND column_name = 'beforeData'
    ) THEN
        ALTER TABLE "AuditEvent" ADD COLUMN "beforeData" JSON;
        RAISE NOTICE 'Added beforeData column to AuditEvent';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'AuditEvent' AND column_name = 'afterData'
    ) THEN
        ALTER TABLE "AuditEvent" ADD COLUMN "afterData" JSON;
        RAISE NOTICE 'Added afterData column to AuditEvent';
    END IF;

END $$;