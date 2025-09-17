-- Add company column to materials table
ALTER TABLE materials 
ADD COLUMN IF NOT EXISTS company TEXT;

-- Add comment to the column
COMMENT ON COLUMN materials.company IS 'Material producer/manufacturer company name';

-- Update existing records to have a default company if needed
-- UPDATE materials SET company = 'Unknown' WHERE company IS NULL;

-- Verify the column was added
SELECT column_name, data_type, is_nullable 
FROM information_schema.columns 
WHERE table_name = 'materials' AND column_name = 'company';
