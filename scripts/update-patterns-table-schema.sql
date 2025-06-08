-- Check current table structure
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'patterns';

-- Add missing columns to patterns table
ALTER TABLE patterns 
ADD COLUMN IF NOT EXISTS active BOOLEAN DEFAULT true,
ADD COLUMN IF NOT EXISTS color VARCHAR(7),
ADD COLUMN IF NOT EXISTS color_hex VARCHAR(7),
ADD COLUMN IF NOT EXISTS finish_type VARCHAR(50) DEFAULT 'solid';

-- Update color_hex from color if color exists but color_hex doesn't
UPDATE patterns 
SET color_hex = color 
WHERE color IS NOT NULL AND color_hex IS NULL;

-- Set default finish_type for existing records
UPDATE patterns
SET finish_type = 'solid'
WHERE finish_type IS NULL;

-- Check updated table structure
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'patterns';
