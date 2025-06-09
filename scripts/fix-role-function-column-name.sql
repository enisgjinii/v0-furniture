-- Fix the column name in the user_has_role_simple function
-- The user_roles table uses 'name' not 'role_name'

BEGIN;

-- Drop and recreate the function with the correct column name
DROP FUNCTION IF EXISTS public.user_has_role_simple(uuid, text);

-- Create the corrected user_has_role function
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
  -- Fixed: use 'name' instead of 'role_name' for the user_roles table
  RETURN EXISTS (
    SELECT 1
    FROM role_assignments ra
    JOIN user_roles ur ON ra.role_id = ur.id
    WHERE ra.user_id = check_user_id
    AND ur.name = role_name
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Update the wrapper function as well
DROP FUNCTION IF EXISTS public.user_has_role(uuid, text);

CREATE OR REPLACE FUNCTION public.user_has_role(user_id UUID, role_name TEXT)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN public.user_has_role_simple(user_id, role_name);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

COMMIT;
