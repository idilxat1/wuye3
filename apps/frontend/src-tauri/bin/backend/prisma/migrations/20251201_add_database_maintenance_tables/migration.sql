CREATE TYPE "BackupType" AS ENUM ('FULL', 'INCREMENTAL', 'SNAPSHOT');
CREATE TYPE "MaintenancePlanStatus" AS ENUM ('DRAFT', 'ACTIVE', 'PAUSED');
CREATE TYPE "MaintenanceRunStatus" AS ENUM ('PENDING', 'RUNNING', 'SUCCESS', 'FAILED');
CREATE TYPE "DataQualitySeverity" AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL');
CREATE TYPE "DataQualityRuleState" AS ENUM ('DRAFT', 'ACTIVE', 'PAUSED');
CREATE TYPE "DataQualityViolationStatus" AS ENUM ('OPEN', 'ACKNOWLEDGED', 'RESOLVED');
CREATE TYPE "ArchiveStrategy" AS ENUM ('PARTITION', 'COLD_STORAGE', 'SNAPSHOT');
CREATE TYPE "IndexIssueType" AS ENUM ('MISSING_INDEX', 'UNUSED_INDEX', 'BLOATED_INDEX', 'HOT_QUERY');
CREATE TYPE "IndexInsightStatus" AS ENUM ('OPEN', 'PLANNED', 'COMPLETED', 'IGNORED');

-- DatabaseBackupPlan table
CREATE TABLE "DatabaseBackupPlan" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" "BackupType" NOT NULL,
    "scheduleCron" TEXT NOT NULL,
    "retentionDays" INTEGER NOT NULL DEFAULT 30,
    "storageEndpoint" TEXT NOT NULL,
    "storageRegion" TEXT,
    "status" "MaintenancePlanStatus" NOT NULL DEFAULT 'ACTIVE',
    "lastRunAt" TIMESTAMP(3),
    "nextRunAt" TIMESTAMP(3),
    "lastOutcome" "MaintenanceRunStatus",
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DatabaseBackupPlan_pkey" PRIMARY KEY ("id")
);

-- DatabaseBackupRun table
CREATE TABLE "DatabaseBackupRun" (
    "id" TEXT NOT NULL,
    "planId" TEXT NOT NULL,
    "status" "MaintenanceRunStatus" NOT NULL,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),
    "durationMs" INTEGER,
    "sizeBytes" INTEGER,
    "artifactUri" TEXT,
    "checksum" TEXT,
    "failureReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DatabaseBackupRun_pkey" PRIMARY KEY ("id")
);

-- DataQualityRule table
CREATE TABLE "DataQualityRule" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "severity" "DataQualitySeverity" NOT NULL DEFAULT 'MEDIUM',
    "description" TEXT,
    "sqlSnippet" TEXT NOT NULL,
    "owner" TEXT,
    "state" "DataQualityRuleState" NOT NULL DEFAULT 'DRAFT',
    "lastRunAt" TIMESTAMP(3),
    "lastStatus" "MaintenanceRunStatus",
    "tags" TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DataQualityRule_pkey" PRIMARY KEY ("id")
);

-- DataQualityViolation table
CREATE TABLE "DataQualityViolation" (
    "id" TEXT NOT NULL,
    "ruleId" TEXT NOT NULL,
    "detectedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "rowCount" INTEGER NOT NULL DEFAULT 0,
    "sample" JSONB,
    "status" "DataQualityViolationStatus" NOT NULL DEFAULT 'OPEN',
    "resolvedAt" TIMESTAMP(3),
    "resolvedBy" TEXT,
    "notes" TEXT,

    CONSTRAINT "DataQualityViolation_pkey" PRIMARY KEY ("id")
);

-- ArchivePolicy table
CREATE TABLE "ArchivePolicy" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "tableName" TEXT NOT NULL,
    "partitionField" TEXT,
    "retentionDays" INTEGER NOT NULL,
    "strategy" "ArchiveStrategy" NOT NULL,
    "scope" JSONB,
    "status" "MaintenancePlanStatus" NOT NULL DEFAULT 'DRAFT',
    "lastRunAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ArchivePolicy_pkey" PRIMARY KEY ("id")
);

-- ArchiveRun table
CREATE TABLE "ArchiveRun" (
    "id" TEXT NOT NULL,
    "policyId" TEXT NOT NULL,
    "status" "MaintenanceRunStatus" NOT NULL,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),
    "processedRows" INTEGER,
    "transferredBytes" INTEGER,
    "notes" TEXT,
    "errorMessage" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ArchiveRun_pkey" PRIMARY KEY ("id")
);

-- IndexInsight table
CREATE TABLE "IndexInsight" (
    "id" TEXT NOT NULL,
    "tableName" TEXT NOT NULL,
    "indexName" TEXT,
    "issueType" "IndexIssueType" NOT NULL,
    "impactScore" DOUBLE PRECISION NOT NULL,
    "recommendation" TEXT NOT NULL,
    "status" "IndexInsightStatus" NOT NULL DEFAULT 'OPEN',
    "detectedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolvedAt" TIMESTAMP(3),
    "notes" TEXT,

    CONSTRAINT "IndexInsight_pkey" PRIMARY KEY ("id")
);

-- AuditEvent table
CREATE TABLE "AuditEvent" (
    "id" TEXT NOT NULL,
    "resource" TEXT NOT NULL,
    "resourceId" TEXT,
    "action" TEXT NOT NULL,
    "actorId" TEXT,
    "actorName" TEXT,
    "actorRole" "UserRole",
    "beforeData" JSONB,
    "afterData" JSONB,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditEvent_pkey" PRIMARY KEY ("id")
);

-- Add foreign key constraints
ALTER TABLE "DatabaseBackupRun" ADD CONSTRAINT "DatabaseBackupRun_planId_fkey" FOREIGN KEY ("planId") REFERENCES "DatabaseBackupPlan"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "DataQualityViolation" ADD CONSTRAINT "DataQualityViolation_ruleId_fkey" FOREIGN KEY ("ruleId") REFERENCES "DataQualityRule"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ArchiveRun" ADD CONSTRAINT "ArchiveRun_policyId_fkey" FOREIGN KEY ("policyId") REFERENCES "ArchivePolicy"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Create indexes for better performance
CREATE INDEX "DatabaseBackupPlan_status_idx" ON "DatabaseBackupPlan"("status");
CREATE INDEX "DatabaseBackupPlan_lastRunAt_idx" ON "DatabaseBackupPlan"("lastRunAt");
CREATE INDEX "DatabaseBackupRun_planId_idx" ON "DatabaseBackupRun"("planId");
CREATE INDEX "DatabaseBackupRun_status_idx" ON "DatabaseBackupRun"("status");
CREATE INDEX "DatabaseBackupRun_startedAt_idx" ON "DatabaseBackupRun"("startedAt");
CREATE INDEX "DataQualityRule_state_idx" ON "DataQualityRule"("state");
CREATE INDEX "DataQualityViolation_ruleId_idx" ON "DataQualityViolation"("ruleId");
CREATE INDEX "DataQualityViolation_status_idx" ON "DataQualityViolation"("status");
CREATE INDEX "DataQualityViolation_detectedAt_idx" ON "DataQualityViolation"("detectedAt");
CREATE INDEX "ArchivePolicy_status_idx" ON "ArchivePolicy"("status");
CREATE INDEX "ArchivePolicy_tableName_idx" ON "ArchivePolicy"("tableName");
CREATE INDEX "ArchiveRun_policyId_idx" ON "ArchiveRun"("policyId");
CREATE INDEX "ArchiveRun_status_idx" ON "ArchiveRun"("status");
CREATE INDEX "ArchiveRun_startedAt_idx" ON "ArchiveRun"("startedAt");
CREATE INDEX "IndexInsight_status_idx" ON "IndexInsight"("status");
CREATE INDEX "IndexInsight_tableName_idx" ON "IndexInsight"("tableName");
CREATE INDEX "IndexInsight_issueType_idx" ON "IndexInsight"("issueType");
CREATE INDEX "AuditEvent_resource_idx" ON "AuditEvent"("resource");
CREATE INDEX "AuditEvent_action_idx" ON "AuditEvent"("action");
CREATE INDEX "AuditEvent_createdAt_idx" ON "AuditEvent"("createdAt");
