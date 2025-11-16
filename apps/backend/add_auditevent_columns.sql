-- Add missing AuditEvent columns
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'AuditEvent' AND column_name = 'resource'
    ) THEN
        ALTER TABLE "AuditEvent" ADD COLUMN "resource" TEXT;
        RAISE NOTICE 'Added resource column to AuditEvent';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'AuditEvent' AND column_name = 'resourceId'
    ) THEN
        ALTER TABLE "AuditEvent" ADD COLUMN "resourceId" TEXT;
        RAISE NOTICE 'Added resourceId column to AuditEvent';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'AuditEvent' AND column_name = 'action'
    ) THEN
        ALTER TABLE "AuditEvent" ADD COLUMN "action" TEXT;
        RAISE NOTICE 'Added action column to AuditEvent';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'AuditEvent' AND column_name = 'actorId'
    ) THEN
        ALTER TABLE "AuditEvent" ADD COLUMN "actorId" TEXT;
        RAISE NOTICE 'Added actorId column to AuditEvent';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'AuditEvent' AND column_name = 'actorName'
    ) THEN
        ALTER TABLE "AuditEvent" ADD COLUMN "actorName" TEXT;
        RAISE NOTICE 'Added actorName column to AuditEvent';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'AuditEvent' AND column_name = 'actorRole'
    ) THEN
        ALTER TABLE "AuditEvent" ADD COLUMN "actorRole" TEXT;
        RAISE NOTICE 'Added actorRole column to AuditEvent';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'AuditEvent' AND column_name = 'ipAddress'
    ) THEN
        ALTER TABLE "AuditEvent" ADD COLUMN "ipAddress" TEXT;
        RAISE NOTICE 'Added ipAddress column to AuditEvent';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'AuditEvent' AND column_name = 'userAgent'
    ) THEN
        ALTER TABLE "AuditEvent" ADD COLUMN "userAgent" TEXT;
        RAISE NOTICE 'Added userAgent column to AuditEvent';
    END IF;

END $$;