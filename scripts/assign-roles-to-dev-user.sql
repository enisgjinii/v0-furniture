-- First, let's check if the roles exist and create them if needed
INSERT INTO user_roles (id, name, description, permissions) VALUES 
  ('admin-role-id', 'admin', 'System Administrator', '{"all": true}'),
  ('operator-role-id', 'operator', 'Production Operator', '{"manage_orders": true, "manage_inventory": true}')
ON CONFLICT (name) DO UPDATE SET
  description = EXCLUDED.description,
  permissions = EXCLUDED.permissions;

-- Find the user ID for dev@setles.si
-- Note: We'll need to get this from the auth.users table or profiles
DO $$
DECLARE
    user_uuid UUID;
    admin_role_uuid UUID;
    operator_role_uuid UUID;
BEGIN
    -- Get the user ID (this might need to be adjusted based on how you store user emails)
    SELECT id INTO user_uuid FROM profiles WHERE email = 'dev@setles.si' OR full_name LIKE '%dev@setles.si%';
    
    -- If not found in profiles, you might need to manually set the UUID
    -- Replace this with the actual user UUID from your auth.users table
    -- user_uuid := 'your-actual-user-uuid-here';
    
    -- Get role IDs
    SELECT id INTO admin_role_uuid FROM user_roles WHERE name = 'admin';
    SELECT id INTO operator_role_uuid FROM user_roles WHERE name = 'operator';
    
    -- Remove any existing role assignments for this user
    DELETE FROM role_assignments WHERE user_id = user_uuid;
    
    -- Add admin role
    INSERT INTO role_assignments (user_id, role_id, assigned_by, assigned_at, notes)
    VALUES (user_uuid, admin_role_uuid, user_uuid, NOW(), 'Initial admin assignment');
    
    -- Add operator role  
    INSERT INTO role_assignments (user_id, role_id, assigned_by, assigned_at, notes)
    VALUES (user_uuid, operator_role_uuid, user_uuid, NOW(), 'Initial operator assignment');
    
    RAISE NOTICE 'Successfully assigned admin and operator roles to user: %', user_uuid;
    
EXCEPTION
    WHEN OTHERS THEN
        RAISE NOTICE 'Error: %', SQLERRM;
        RAISE NOTICE 'Make sure to replace user_uuid with the actual UUID from auth.users table';
END $$;

-- Verify the assignments
SELECT 
    p.full_name,
    p.email,
    ur.name as role_name,
    ra.assigned_at
FROM profiles p
JOIN role_assignments ra ON p.id = ra.user_id  
JOIN user_roles ur ON ra.role_id = ur.id
WHERE p.email = 'dev@setles.si' OR p.full_name LIKE '%dev@setles.si%'
ORDER BY ra.assigned_at;
