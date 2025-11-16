-- CreateEnum
CREATE TYPE "SchemaChangeStatus" AS ENUM ('PROPOSED', 'APPROVED', 'APPLIED', 'ROLLEDBACK', 'REJECTED');

-- CreateTable
CREATE TABLE "SchemaChange" (
    "id" TEXT NOT NULL,
    "version" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "scriptPath" TEXT,
    "checksum" TEXT,
    "status" "SchemaChangeStatus" NOT NULL DEFAULT 'PROPOSED',
    "breaking" BOOLEAN NOT NULL DEFAULT false,
    "appliedBy" TEXT,
    "appliedAt" TIMESTAMP(3),
    "reviewNotes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SchemaChange_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "SchemaChange_version_key" ON "SchemaChange"("version");
