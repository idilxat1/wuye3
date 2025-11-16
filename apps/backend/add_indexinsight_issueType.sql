-- Add missing issueType column to IndexInsight table
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'IndexInsight' 
        AND column_name = 'issueType'
    ) THEN
        ALTER TABLE "IndexInsight" ADD COLUMN "issueType" TEXT;
        RAISE NOTICE 'Added issueType column to IndexInsight table';
    ELSE
        RAISE NOTICE 'issueType column already exists in IndexInsight table';
    END IF;
END $$;