-- Fix Authentication and Admin Setup Script
-- This script will help debug and fix authentication issues

-- First, let's check current authentication state
SELECT 'Current Auth State' as section, auth.uid() as current_user_id, auth.email() as current_email;

-- Check if we have any users in auth.users
SELECT 'Total Users' as section, count(*) as user_count FROM auth.users;

-- Show recent users
SELECT 'Recent Users' as section, id, email, created_at, email_confirmed_at 
FROM auth.users 
ORDER BY created_at DESC 
LIMIT 5;

-- Check role assignments
SELECT 'Role Assignments' as section, 
       ra.user_id, 
       u.email,
       ur.name as role_name
FROM role_assignments ra
JOIN auth.users u ON ra.user_id = u.id
JOIN user_roles ur ON ra.role_id = ur.id
ORDER BY u.created_at DESC;

-- If no admin users exist, let's create a test admin
-- First, ensure we have the admin role
INSERT INTO user_roles (name, description) 
VALUES ('admin', 'Administrator role with full access')
ON CONFLICT (name) DO NOTHING;

-- Create a function to assign admin role to the most recent user
CREATE OR REPLACE FUNCTION assign_admin_to_recent_user()
RETURNS TEXT AS $$
DECLARE
    recent_user_id UUID;
    admin_role_id UUID;
    result_text TEXT;
BEGIN
    -- Get the most recent user
    SELECT id INTO recent_user_id 
    FROM auth.users 
    ORDER BY created_at DESC 
    LIMIT 1;
    
    -- Get admin role id
    SELECT id INTO admin_role_id 
    FROM user_roles 
    WHERE name = 'admin';
    
    IF recent_user_id IS NULL THEN
        RETURN 'No users found. Please sign up first.';
    END IF;
    
    IF admin_role_id IS NULL THEN
        RETURN 'Admin role not found. Please create it first.';
    END IF;
    
    -- Assign admin role
    INSERT INTO role_assignments (user_id, role_id)
    VALUES (recent_user_id, admin_role_id)
    ON CONFLICT (user_id, role_id) DO NOTHING;
    
    result_text := 'Admin role assigned to user: ' || recent_user_id::text;
    RETURN result_text;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Execute the function
SELECT assign_admin_to_recent_user() as admin_assignment_result;

-- Test the role checking functions
SELECT 'Role Function Test' as section,
       user_has_role_safe(auth.uid(), 'admin') as has_admin_role,
       is_admin(auth.uid()) as is_admin_check;

-- Clean up the temporary function
DROP FUNCTION IF EXISTS assign_admin_to_recent_user();

-- Final verification
SELECT 'Final Verification' as section,
       auth.uid() as current_user,
       user_has_role_safe(auth.uid(), 'admin') as has_admin_role,
       (SELECT count(*) FROM role_assignments WHERE user_id = auth.uid()) as role_count;
