-- Comprehensive fix for RLS policies
-- This script fixes the infinite recursion issues and sets up proper RLS policies

-- Step 1: Temporarily disable RLS on problematic tables
ALTER TABLE role_assignments DISABLE ROW LEVEL SECURITY;
ALTER TABLE user_roles DISABLE ROW LEVEL SECURITY;
ALTER TABLE patterns DISABLE ROW LEVEL SECURITY;
ALTER TABLE edge_options DISABLE ROW LEVEL SECURITY;
ALTER TABLE furniture_configurations DISABLE ROW LEVEL SECURITY;
ALTER TABLE orders DISABLE ROW LEVEL SECURITY;

-- Step 2: Drop problematic policies that cause infinite recursion
DROP POLICY IF EXISTS "Allow users to see their own roles" ON user_roles;
DROP POLICY IF EXISTS "Allow users to see roles they have" ON user_roles;
DROP POLICY IF EXISTS "Allow users to see their own role assignments" ON role_assignments;
DROP POLICY IF EXISTS "Users can view their own role assignments" ON role_assignments;
DROP POLICY IF EXISTS "Public read access to user_roles" ON user_roles;

-- Step 3: Create a non-recursive function to check roles
CREATE OR REPLACE FUNCTION public.user_has_role_safe(user_id UUID, role_name TEXT)
RETURNS BOOLEAN AS $$
DECLARE
  is_admin_metadata BOOLEAN;
  role_exists BOOLEAN;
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
  
  -- Direct SQL query without using RLS
  SELECT EXISTS (
    SELECT 1
    FROM role_assignments ra
    JOIN user_roles ur ON ra.role_id = ur.id
    WHERE ra.user_id = user_id
    AND ur.name = role_name
  ) INTO role_exists;
  
  RETURN role_exists;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Step 4: Re-enable RLS with simple policies
ALTER TABLE user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Everyone can read user roles" ON user_roles
  FOR SELECT USING (true);
  
CREATE POLICY "Only admins can modify user roles" ON user_roles
  USING (public.user_has_role_safe(auth.uid(), 'admin'));

ALTER TABLE role_assignments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can read their own role assignments" ON role_assignments
  FOR SELECT USING (user_id = auth.uid() OR public.user_has_role_safe(auth.uid(), 'admin'));
  
CREATE POLICY "Only admins can modify role assignments" ON role_assignments
  USING (public.user_has_role_safe(auth.uid(), 'admin'));

-- Step 5: Re-enable RLS on other tables with appropriate policies
ALTER TABLE patterns ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Everyone can read patterns" ON patterns
  FOR SELECT USING (true);
  
CREATE POLICY "Only admins can modify patterns" ON patterns
  USING (public.user_has_role_safe(auth.uid(), 'admin'));

ALTER TABLE edge_options ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Everyone can read edge options" ON edge_options
  FOR SELECT USING (true);
  
CREATE POLICY "Only admins can modify edge options" ON edge_options
  USING (public.user_has_role_safe(auth.uid(), 'admin'));

ALTER TABLE furniture_configurations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can read their own configurations" ON furniture_configurations
  FOR SELECT USING (user_id = auth.uid() OR public.user_has_role_safe(auth.uid(), 'admin'));
  
CREATE POLICY "Users can modify their own configurations" ON furniture_configurations
  USING (user_id = auth.uid() OR public.user_has_role_safe(auth.uid(), 'admin'));

ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can read their own orders" ON orders
  FOR SELECT USING (user_id = auth.uid() OR public.user_has_role_safe(auth.uid(), 'admin'));
  
CREATE POLICY "Users can create their own orders" ON orders
  FOR INSERT WITH CHECK (user_id = auth.uid());
  
CREATE POLICY "Only admins can modify orders" ON orders
  FOR UPDATE USING (public.user_has_role_safe(auth.uid(), 'admin'));

-- Step 6: Grant necessary permissions
GRANT SELECT ON user_roles TO anon, authenticated;
GRANT SELECT ON role_assignments TO authenticated;
GRANT SELECT ON patterns TO anon, authenticated;
GRANT SELECT ON edge_options TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON furniture_configurations TO authenticated;
GRANT SELECT, INSERT ON orders TO authenticated;
GRANT ALL ON orders TO service_role;

-- Step 7: Update the hasRole function to use the safe version
CREATE OR REPLACE FUNCTION public.has_role_fixed(in_user_id UUID, in_role_name TEXT)
RETURNS BOOLEAN AS $$
BEGIN
    RETURN public.user_has_role_safe(in_user_id, in_role_name);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
