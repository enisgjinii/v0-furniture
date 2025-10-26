-- Add category column to furniture_configurations table for room categorization
ALTER TABLE furniture_configurations 
ADD COLUMN IF NOT EXISTS category TEXT DEFAULT 'living room';

-- Add index for better query performance on category filtering
CREATE INDEX IF NOT EXISTS idx_furniture_configurations_category 
ON furniture_configurations(category);

-- Add comment to explain the column
COMMENT ON COLUMN furniture_configurations.category IS 'Room category for the furniture design (kitchen, bedroom, bathroom, living room)';
