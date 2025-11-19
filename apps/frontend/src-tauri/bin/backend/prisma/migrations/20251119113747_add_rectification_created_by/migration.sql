/*
  Warnings:

  - You are about to drop the column `createdAt` on the `ArchiveRun` table. All the data in the column will be lost.

*/
-- DropIndex
DROP INDEX "ArchivePolicy_status_idx";

-- DropIndex
DROP INDEX "ArchivePolicy_tableName_idx";

-- DropIndex
DROP INDEX "ArchiveRun_policyId_idx";

-- DropIndex
DROP INDEX "ArchiveRun_startedAt_idx";

-- DropIndex
DROP INDEX "ArchiveRun_status_idx";

-- DropIndex
DROP INDEX "AuditEvent_action_idx";

-- DropIndex
DROP INDEX "AuditEvent_createdAt_idx";

-- DropIndex
DROP INDEX "AuditEvent_resource_idx";

-- DropIndex
DROP INDEX "DataQualityRule_state_idx";

-- DropIndex
DROP INDEX "DataQualityViolation_detectedAt_idx";

-- DropIndex
DROP INDEX "DataQualityViolation_ruleId_idx";

-- DropIndex
DROP INDEX "DataQualityViolation_status_idx";

-- DropIndex
DROP INDEX "DatabaseBackupPlan_lastRunAt_idx";

-- DropIndex
DROP INDEX "DatabaseBackupPlan_status_idx";

-- DropIndex
DROP INDEX "DatabaseBackupRun_planId_idx";

-- DropIndex
DROP INDEX "DatabaseBackupRun_startedAt_idx";

-- DropIndex
DROP INDEX "DatabaseBackupRun_status_idx";

-- DropIndex
DROP INDEX "IndexInsight_issueType_idx";

-- DropIndex
DROP INDEX "IndexInsight_status_idx";

-- DropIndex
DROP INDEX "IndexInsight_tableName_idx";

-- AlterTable
ALTER TABLE "ArchiveRun" DROP COLUMN "createdAt";

-- AlterTable
ALTER TABLE "Company" ADD COLUMN     "email" TEXT;

-- AlterTable
ALTER TABLE "RectificationNotice" ADD COLUMN     "createdById" TEXT;

-- AlterTable
ALTER TABLE "SystemSetting" ADD COLUMN     "smtpHost" TEXT,
ADD COLUMN     "smtpPassword" TEXT,
ADD COLUMN     "smtpPort" INTEGER,
ADD COLUMN     "smtpSecure" BOOLEAN,
ADD COLUMN     "smtpUser" TEXT;

-- AddForeignKey
ALTER TABLE "RectificationNotice" ADD CONSTRAINT "RectificationNotice_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
