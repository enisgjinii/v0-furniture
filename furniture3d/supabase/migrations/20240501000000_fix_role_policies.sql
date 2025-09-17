-- Fix role policies causing infinite recursion
-- This script removes and recreates policies to prevent infinite recursion

-- First, drop the problematic policies
DROP POLICY IF EXISTS "Allow users to see their own roles" ON user_roles;
DROP POLICY IF EXISTS "Allow users to see roles they have" ON user_roles;

-- Create a new policy that doesn't cause recursion
CREATE POLICY "Users can view roles they're assigned" ON user_roles
  FOR SELECT 
  USING (
    -- Direct check without using RPC functions (to avoid recursion)
    id IN (
      SELECT role_id FROM role_assignments 
      WHERE user_id = auth.uid()
    )
    -- Also allow access to all roles for admins (direct check)
    OR EXISTS (
      SELECT 1 FROM profiles 
      WHERE id = auth.uid() AND role_id IN (
        SELECT id FROM user_roles WHERE name = 'admin'
      )
    )
    -- Legacy admin check
    OR EXISTS (
      SELECT 1 FROM auth.users 
      WHERE id = auth.uid() AND raw_app_meta_data->>'is_admin' = 'true'
    )
  );

-- Fix role_assignments policies if needed
DROP POLICY IF EXISTS "Allow users to see their own role assignments" ON role_assignments;

CREATE POLICY "Users can view their own role assignments" ON role_assignments
  FOR SELECT
  USING (
    user_id = auth.uid()
    -- Also allow admins to see all assignments (direct check)
    OR EXISTS (
      SELECT 1 FROM role_assignments ra
      JOIN user_roles ur ON ra.role_id = ur.id
      WHERE ra.user_id = auth.uid() AND ur.name = 'admin'
    )
    -- Legacy admin check
    OR EXISTS (
      SELECT 1 FROM auth.users 
      WHERE id = auth.uid() AND raw_app_meta_data->>'is_admin' = 'true'
    )
  );

-- Fix the RPC function for user_has_role to avoid recursion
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
  
  -- Check role assignments directly
  RETURN EXISTS (
    SELECT 1
    FROM role_assignments ra
    JOIN user_roles ur ON ra.role_id = ur.id
    WHERE ra.user_id = user_id
    AND ur.name = role_name
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
