-- Fix ArchivePolicy table to match Prisma schema
-- This migration aligns the database with the current Prisma schema

-- First, let's see what we currently have
SELECT 'Current ArchivePolicy columns:' as info;
SELECT column_name, data_type, is_nullable 
FROM information_schema.columns 
WHERE table_name = 'ArchivePolicy' 
ORDER BY ordinal_position;

-- Drop columns that don't exist in Prisma schema (if they exist)
ALTER TABLE "ArchivePolicy" 
DROP COLUMN IF EXISTS "description",
DROP COLUMN IF EXISTS "archiveColumn",
DROP COLUMN IF EXISTS "archiveCondition",
DROP COLUMN IF EXISTS "archiveThreshold",
DROP COLUMN IF EXISTS "targetStorage",
DROP COLUMN IF EXISTS "compressionEnabled",
DROP COLUMN IF EXISTS "encryptionEnabled",
DROP COLUMN IF EXISTS "lastRunAt",
DROP COLUMN IF EXISTS "nextRunAt";

-- Add columns that are missing (if they don't exist)
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'ArchivePolicy' AND column_name = 'partitionField'
    ) THEN
        ALTER TABLE "ArchivePolicy" ADD COLUMN "partitionField" TEXT;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'ArchivePolicy' AND column_name = 'scope'
    ) THEN
        ALTER TABLE "ArchivePolicy" ADD COLUMN "scope" JSONB;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'ArchivePolicy' AND column_name = 'retentionDays'
    ) THEN
        ALTER TABLE "ArchivePolicy" ADD COLUMN "retentionDays" INTEGER NOT NULL DEFAULT 30;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'ArchivePolicy' AND column_name = 'strategy'
    ) THEN
        ALTER TABLE "ArchivePolicy" ADD COLUMN "strategy" TEXT NOT NULL DEFAULT 'PARTITION';
    END IF;
END $$;

-- Do the same for ArchiveRun table
SELECT 'Current ArchiveRun columns:' as info;
SELECT column_name, data_type, is_nullable 
FROM information_schema.columns 
WHERE table_name = 'ArchiveRun' 
ORDER BY ordinal_position;

-- Fix ArchiveRun table
ALTER TABLE "ArchiveRun" 
DROP COLUMN IF EXISTS "errorMessage";

-- Add missing columns
DO $$
BEGIN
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
END $$;