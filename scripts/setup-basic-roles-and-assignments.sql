-- Setup basic roles and user assignments

-- Insert basic roles if they don't exist
INSERT INTO user_roles (id, name, description, permissions, created_at)
VALUES 
    (gen_random_uuid(), 'admin', 'Administrator with full access', '{"all": true}'::jsonb, NOW()),
    (gen_random_uuid(), 'operator', 'Operator with limited access', '{"read": true, "write": true}'::jsonb, NOW()),
    (gen_random_uuid(), 'user', 'Regular user with basic access', '{"read": true}'::jsonb, NOW())
ON CONFLICT (name) DO NOTHING;

-- Function to assign role to current user
CREATE OR REPLACE FUNCTION assign_role_to_current_user(role_name TEXT)
RETURNS TEXT AS $$
DECLARE
    role_uuid UUID;
    current_user_id UUID;
BEGIN
    -- Get current user ID
    current_user_id := auth.uid();
    
    IF current_user_id IS NULL THEN
        RETURN 'Error: No authenticated user';
    END IF;
    
    -- Get role ID
    SELECT id INTO role_uuid FROM user_roles WHERE name = role_name;
    
    IF role_uuid IS NULL THEN
        RETURN 'Error: Role not found: ' || role_name;
    END IF;
    
    -- Insert role assignment
    INSERT INTO user_role_assignments (user_id, role_id, assigned_by, assigned_at)
    VALUES (current_user_id, role_uuid, current_user_id, NOW())
    ON CONFLICT (user_id, role_id) DO NOTHING;
    
    RETURN 'Success: Role ' || role_name || ' assigned to user ' || current_user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permission
GRANT EXECUTE ON FUNCTION assign_role_to_current_user(TEXT) TO authenticated;

-- Show current roles
SELECT 
    ur.name as role_name,
    ur.description,
    ur.permissions
FROM user_roles ur
ORDER BY ur.name;

RAISE NOTICE 'Basic roles setup complete. Use SELECT assign_role_to_current_user(''admin'') to assign admin role to yourself.';
