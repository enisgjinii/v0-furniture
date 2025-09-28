-- Fix user roles and assignments for dev@setles.si
-- Create all required roles if they don't exist
INSERT INTO user_roles (id, name, description, permissions) 
VALUES 
  (gen_random_uuid(), 'admin', 'Administrator with full access', '{"all": true}'::jsonb),
  (gen_random_uuid(), 'operator', 'Operator with order management access', '{"orders": ["read", "update"], "cutting_lists": ["read", "download"]}'::jsonb),
  (gen_random_uuid(), 'user', 'Regular user with basic access', '{"orders": ["create", "read_own"], "configurations": ["create", "read", "update"]}'::jsonb)
ON CONFLICT (name) DO NOTHING;

-- Clear existing role assignments for dev@setles.si to start fresh
DELETE FROM role_assignments 
WHERE user_id IN (
  SELECT id FROM auth.users WHERE email = 'dev@setles.si'
);

-- Assign all three roles to dev@setles.si
DO $$
DECLARE
    admin_role_id uuid;
    operator_role_id uuid;
    user_role_id uuid;
    target_user_id uuid;
BEGIN
    -- Get role IDs
    SELECT id INTO admin_role_id FROM user_roles WHERE name = 'admin';
    SELECT id INTO operator_role_id FROM user_roles WHERE name = 'operator';
    SELECT id INTO user_role_id FROM user_roles WHERE name = 'user';
    
    -- Get user ID for dev@setles.si
    SELECT id INTO target_user_id FROM auth.users WHERE email = 'dev@setles.si';
    
    IF target_user_id IS NOT NULL THEN
        -- Assign admin role
        INSERT INTO role_assignments (id, user_id, role_id, assigned_by, assigned_at, notes)
        VALUES (gen_random_uuid(), target_user_id, admin_role_id, target_user_id, NOW(), 'Admin access for dev user');
        
        -- Assign operator role
        INSERT INTO role_assignments (id, user_id, role_id, assigned_by, assigned_at, notes)
        VALUES (gen_random_uuid(), target_user_id, operator_role_id, target_user_id, NOW(), 'Operator access for dev user');
        
        -- Assign user role
        INSERT INTO role_assignments (id, user_id, role_id, assigned_by, assigned_at, notes)
        VALUES (gen_random_uuid(), target_user_id, user_role_id, target_user_id, NOW(), 'User access for dev user');
        
        RAISE NOTICE 'Successfully assigned all roles to dev@setles.si (ID: %)', target_user_id;
    ELSE
        RAISE NOTICE 'User dev@setles.si not found in auth.users table';
    END IF;
END $$;

-- Verify the assignments
SELECT 
    u.email,
    ur.name as role_name,
    ra.assigned_at,
    ra.notes
FROM auth.users u
JOIN role_assignments ra ON u.id = ra.user_id
JOIN user_roles ur ON ra.role_id = ur.id
WHERE u.email = 'dev@setles.si'
ORDER BY ur.name;
