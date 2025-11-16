-- Add missing resolvedBy column to DataQualityViolation table
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'DataQualityViolation' 
        AND column_name = 'resolvedBy'
    ) THEN
        ALTER TABLE "DataQualityViolation" ADD COLUMN "resolvedBy" TEXT;
        RAISE NOTICE 'Added resolvedBy column to DataQualityViolation table';
    ELSE
        RAISE NOTICE 'resolvedBy column already exists in DataQualityViolation table';
    END IF;
END $$;