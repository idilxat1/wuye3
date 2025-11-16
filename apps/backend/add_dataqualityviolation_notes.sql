-- Add missing notes column to DataQualityViolation table
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'DataQualityViolation' 
        AND column_name = 'notes'
    ) THEN
        ALTER TABLE "DataQualityViolation" ADD COLUMN "notes" TEXT;
        RAISE NOTICE 'Added notes column to DataQualityViolation table';
    ELSE
        RAISE NOTICE 'notes column already exists in DataQualityViolation table';
    END IF;
END $$;