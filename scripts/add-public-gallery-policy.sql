-- Add RLS policy to allow public access to active gallery items
-- This allows the gallery page to display active projects to all users

-- First, check if the policy already exists and drop it if needed
DO $$ 
BEGIN
    IF EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE schemaname = 'public' 
        AND tablename = 'furniture_configurations' 
        AND policyname = 'Public can view active gallery items'
    ) THEN
        DROP POLICY "Public can view active gallery items" ON furniture_configurations;
    END IF;
END $$;

-- Create policy to allow anyone (including anonymous users) to view active projects
CREATE POLICY "Public can view active gallery items" 
ON furniture_configurations
FOR SELECT
TO public
USING (active = true);

-- Verify the policy was created
SELECT 
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd,
    qual
FROM pg_policies 
WHERE tablename = 'furniture_configurations'
ORDER BY policyname;
