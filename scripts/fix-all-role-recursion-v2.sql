-- Fix ALL infinite recursion in role policies
-- This script removes ALL problematic policies and creates new ones that don't cause recursion

BEGIN;

-- First, drop existing functions that might conflict
DROP FUNCTION IF EXISTS public.user_has_role(uuid, text);
DROP FUNCTION IF EXISTS public.user_has_role_simple(uuid, text);
DROP FUNCTION IF EXISTS public.is_admin();

-- Drop ALL policies on both tables to ensure we start clean
DROP POLICY IF EXISTS "Allow users to see their own roles" ON user_roles;
DROP POLICY IF EXISTS "Allow users to see roles they have" ON user_roles;
DROP POLICY IF EXISTS "Users can view roles they're assigned" ON user_roles;
DROP POLICY IF EXISTS "Public can view all roles" ON user_roles;
DROP POLICY IF EXISTS "Anyone can view roles" ON user_roles;
DROP POLICY IF EXISTS "Only admins can modify roles" ON user_roles;
DROP POLICY IF EXISTS "Allow users to see their own role assignments" ON role_assignments;
DROP POLICY IF EXISTS "Users can view their own role assignments" ON role_assignments;
DROP POLICY IF EXISTS "Users can view their own assignments" ON role_assignments;
DROP POLICY IF EXISTS "Only admins can modify assignments" ON role_assignments;
DROP POLICY IF EXISTS "Admins can manage all roles" ON user_roles;
DROP POLICY IF EXISTS "Admins can manage all role assignments" ON role_assignments;

-- Drop any other policies that might exist
DO $$
DECLARE
    pol record;
BEGIN
    FOR pol IN 
        SELECT policyname, tablename
        FROM pg_policies 
        WHERE tablename IN ('user_roles', 'role_assignments')
    LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON %I', pol.policyname, pol.tablename);
    END LOOP;
END
$$;

-- Create a simplified user_has_role function that doesn't cause recursion
CREATE OR REPLACE FUNCTION public.user_has_role_simple(check_user_id UUID, role_name TEXT)
RETURNS BOOLEAN AS $$
DECLARE
  is_admin_metadata BOOLEAN DEFAULT FALSE;
BEGIN
  -- Check app_metadata first (for backward compatibility)
  SELECT COALESCE((raw_app_meta_data->>'is_admin')::BOOLEAN, FALSE) 
  INTO is_admin_metadata
  FROM auth.users
  WHERE id = check_user_id;
  
  -- Return true early if user has admin metadata and we're checking for admin role
  IF is_admin_metadata = TRUE AND role_name = 'admin' THEN
    RETURN TRUE;
  END IF;
  
  -- TEMPORARY: For development, allow admin/operator access if user email contains 'setles.si'
  IF role_name IN ('admin', 'operator') THEN
    IF EXISTS (
      SELECT 1 FROM auth.users 
      WHERE id = check_user_id 
      AND email LIKE '%setles.si%'
    ) THEN
      RETURN TRUE;
    END IF;
  END IF;
  
  -- Check role assignments directly without using policies
  RETURN EXISTS (
    SELECT 1
    FROM role_assignments ra
    JOIN user_roles ur ON ra.role_id = ur.id
    WHERE ra.user_id = check_user_id
    AND ur.name = role_name
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create a function to check if a user is an admin (used in policies)
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
DECLARE
  current_user_id UUID;
  is_admin_metadata BOOLEAN DEFAULT FALSE;
  has_admin_email BOOLEAN DEFAULT FALSE;
BEGIN
  -- Get current user ID
  current_user_id := auth.uid();
  
  -- No user ID means not authenticated
  IF current_user_id IS NULL THEN
    RETURN FALSE;
  END IF;
  
  -- Check app_metadata
  SELECT COALESCE((raw_app_meta_data->>'is_admin')::BOOLEAN, FALSE) 
  INTO is_admin_metadata
  FROM auth.users
  WHERE id = current_user_id;
  
  IF is_admin_metadata = TRUE THEN
    RETURN TRUE;
  END IF;
  
  -- Check email domain for development
  SELECT EXISTS (
    SELECT 1 FROM auth.users 
    WHERE id = current_user_id 
    AND email LIKE '%setles.si%'
  ) INTO has_admin_email;
  
  IF has_admin_email = TRUE THEN
    RETURN TRUE;
  END IF;
  
  RETURN FALSE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create a wrapper function with the original signature for backward compatibility
CREATE OR REPLACE FUNCTION public.user_has_role(user_id UUID, role_name TEXT)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN public.user_has_role_simple(user_id, role_name);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Now create simple, non-recursive policies

-- 1. For user_roles table
CREATE POLICY "Anyone can view roles" ON user_roles
  FOR SELECT 
  USING (true);

CREATE POLICY "Only admins can modify roles" ON user_roles
  FOR ALL
  USING (public.is_admin());

-- 2. For role_assignments table
CREATE POLICY "Users can view their own assignments" ON role_assignments
  FOR SELECT
  USING (
    user_id = auth.uid() OR public.is_admin()
  );

CREATE POLICY "Only admins can modify assignments" ON role_assignments
  FOR ALL
  USING (public.is_admin());

-- Enable RLS on both tables
ALTER TABLE user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE role_assignments ENABLE ROW LEVEL SECURITY;

COMMIT;
