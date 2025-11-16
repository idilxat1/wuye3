-- Add missing IndexInsight columns
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'IndexInsight' AND column_name = 'impactScore'
    ) THEN
        ALTER TABLE "IndexInsight" ADD COLUMN "impactScore" REAL;
        RAISE NOTICE 'Added impactScore column to IndexInsight';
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
        WHERE table_name = 'IndexInsight' AND column_name = 'resolvedAt'
    ) THEN
        ALTER TABLE "IndexInsight" ADD COLUMN "resolvedAt" TIMESTAMP;
        RAISE NOTICE 'Added resolvedAt column to IndexInsight';
    END IF;

END $$;