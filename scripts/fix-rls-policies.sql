-- Fix infinite recursion in RLS policies
-- This script removes problematic policies that cause infinite recursion

-- Drop the problematic policies that cause infinite recursion
DROP POLICY IF EXISTS "Allow users to see their own roles" ON user_roles;
DROP POLICY IF EXISTS "Allow users to see roles they have" ON user_roles;
DROP POLICY IF EXISTS "Allow users to see their own role assignments" ON role_assignments;

-- Temporarily disable RLS on problematic tables
ALTER TABLE role_assignments DISABLE ROW LEVEL SECURITY;
ALTER TABLE user_roles DISABLE ROW LEVEL SECURITY;

-- Create a simpler, non-recursive policy for user_roles
CREATE POLICY "Public read access to user_roles" ON user_roles
  FOR SELECT 
  USING (true);

-- Create a simpler policy for role_assignments that doesn't cause recursion
CREATE POLICY "Users can view their own role assignments" ON role_assignments
  FOR SELECT
  USING (
    user_id = auth.uid()
    -- Allow service role to see everything
    OR auth.jwt() ->> 'role' = 'service_role'
  );

-- Re-enable RLS with the new policies
ALTER TABLE user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE role_assignments ENABLE ROW LEVEL SECURITY;

-- Update the user_has_role function to avoid recursion
CREATE OR REPLACE FUNCTION public.user_has_role(user_id UUID, role_name TEXT)
RETURNS BOOLEAN AS $$
DECLARE
  is_admin_metadata BOOLEAN;
BEGIN
  -- Check app_metadata first (for backward compatibility)
  SELECT (raw_app_meta_data->>'is_admin')::BOOLEAN INTO is_admin_metadata
  FROM auth.users
  WHERE id = user_id
  AND raw_app_meta_data->>'is_admin' = 'true';
  
  -- Return true early if user has admin metadata and we're checking for admin role
  IF is_admin_metadata = TRUE AND role_name = 'admin' THEN
    RETURN TRUE;
  END IF;
  
  -- Check role assignments directly without using RLS
  RETURN EXISTS (
    SELECT 1
    FROM role_assignments ra
    JOIN user_roles ur ON ra.role_id = ur.id
    WHERE ra.user_id = user_id
    AND ur.name = role_name
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant necessary permissions
GRANT SELECT ON user_roles TO anon, authenticated;
GRANT SELECT ON role_assignments TO authenticated;
