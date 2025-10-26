-- Add category column to furniture_configurations table
-- This allows categorizing designs by room type (kitchen, bedroom, etc.)

ALTER TABLE furniture_configurations 
ADD COLUMN IF NOT EXISTS category TEXT DEFAULT 'living room';

-- Add index for better query performance
CREATE INDEX IF NOT EXISTS idx_furniture_configurations_category 
ON furniture_configurations(category);

-- Add index for active + category queries (used in gallery filtering)
CREATE INDEX IF NOT EXISTS idx_furniture_configurations_active_category 
ON furniture_configurations(active, category) WHERE active = true;

-- Update existing records to have a default category
UPDATE furniture_configurations 
SET category = 'living room' 
WHERE category IS NULL;

COMMENT ON COLUMN furniture_configurations.category IS 'Room category: kitchen, bedroom, bathroom, living room';
