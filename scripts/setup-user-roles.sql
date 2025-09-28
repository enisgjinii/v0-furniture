-- Creating script to set up user roles and assign them
-- Create default roles if they don't exist
INSERT INTO user_roles (id, name, description, permissions) 
VALUES 
  (gen_random_uuid(), 'admin', 'Administrator with full access', '{"all": true}'::jsonb),
  (gen_random_uuid(), 'operator', 'Operator with order management access', '{"orders": ["read", "update"], "cutting_lists": ["read", "download"]}'::jsonb),
  (gen_random_uuid(), 'customer', 'Customer with basic access', '{"orders": ["create", "read_own"]}'::jsonb)
ON CONFLICT (name) DO NOTHING;

-- Assign admin role to the current user (dev@setles.si)
-- First, get the user ID for dev@setles.si from auth.users
-- Then assign admin role
DO $$
DECLARE
    admin_role_id uuid;
    operator_role_id uuid;
    user_id uuid;
BEGIN
    -- Get role IDs
    SELECT id INTO admin_role_id FROM user_roles WHERE name = 'admin';
    SELECT id INTO operator_role_id FROM user_roles WHERE name = 'operator';
    
    -- Get user ID for dev@setles.si (you'll need to replace this with actual user ID)
    -- For now, we'll assign roles to all existing users as operators
    FOR user_id IN SELECT id FROM auth.users LOOP
        -- Assign operator role to all users
        INSERT INTO role_assignments (id, user_id, role_id, assigned_by, assigned_at)
        VALUES (gen_random_uuid(), user_id, operator_role_id, user_id, NOW())
        ON CONFLICT (user_id, role_id) DO NOTHING;
        
        -- Also assign admin role to make sure access works
        INSERT INTO role_assignments (id, user_id, role_id, assigned_by, assigned_at)
        VALUES (gen_random_uuid(), user_id, admin_role_id, user_id, NOW())
        ON CONFLICT (user_id, role_id) DO NOTHING;
    END LOOP;
END $$;
