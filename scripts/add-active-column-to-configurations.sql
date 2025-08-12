-- Add active column to furniture_configurations table for gallery visibility control
ALTER TABLE furniture_configurations 
ADD COLUMN IF NOT EXISTS active BOOLEAN DEFAULT false;

-- Set existing configurations to active by default
UPDATE furniture_configurations 
SET active = true 
WHERE active IS NULL;

-- Add index for better query performance
CREATE INDEX IF NOT EXISTS idx_furniture_configurations_active 
ON furniture_configurations(active);

-- Update RLS policies to include active column access
DROP POLICY IF EXISTS "Users can view their own configurations" ON furniture_configurations;
CREATE POLICY "Users can view their own configurations" ON furniture_configurations
FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Admins can view all configurations" ON furniture_configurations;
CREATE POLICY "Admins can view all configurations" ON furniture_configurations
FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM role_assignments ra
    JOIN user_roles ur ON ra.role_id = ur.id
    WHERE ra.user_id = auth.uid() AND ur.name = 'admin'
  )
);

DROP POLICY IF EXISTS "Users can update their own configurations" ON furniture_configurations;
CREATE POLICY "Users can update their own configurations" ON furniture_configurations
FOR UPDATE USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Admins can update all configurations" ON furniture_configurations;
CREATE POLICY "Admins can update all configurations" ON furniture_configurations
FOR UPDATE USING (
  EXISTS (
    SELECT 1 FROM role_assignments ra
    JOIN user_roles ur ON ra.role_id = ur.id
    WHERE ra.user_id = auth.uid() AND ur.name = 'admin'
  )
);
