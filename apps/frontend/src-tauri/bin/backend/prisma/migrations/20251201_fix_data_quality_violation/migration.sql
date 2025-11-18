-- Add missing rowCount column to DataQualityViolation table
ALTER TABLE "DataQualityViolation" 
ADD COLUMN IF NOT EXISTS "rowCount" INTEGER DEFAULT 0;

-- Update existing rows to have default value
UPDATE "DataQualityViolation" SET "rowCount" = 0 WHERE "rowCount" IS NULL;
