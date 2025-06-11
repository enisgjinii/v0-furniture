-- Script to assign admin role to current user

-- First, ensure we have the basic roles
INSERT INTO user_roles (id, name, description, permissions) 
VALUES 
    (gen_random_uuid(), 'admin', 'Administrator with full access', '{"all": true}'::jsonb),
    (gen_random_uuid(), 'operator', 'Operator with limited admin access', '{"manage_materials": true, "manage_orders": true}'::jsonb),
    (gen_random_uuid(), 'user', 'Regular user', '{"view_materials": true}'::jsonb)
ON CONFLICT (name) DO NOTHING;

-- Function to assign admin role to current user
CREATE OR REPLACE FUNCTION assign_admin_to_current_user()
RETURNS TEXT AS $$
DECLARE
    current_user_id UUID;
    admin_role_id UUID;
    assignment_exists BOOLEAN;
BEGIN
    -- Get current user ID
    current_user_id := auth.uid();
    
    IF current_user_id IS NULL THEN
        RETURN 'Error: No authenticated user found';
    END IF;
    
    -- Get admin role ID
    SELECT id INTO admin_role_id 
    FROM user_roles 
    WHERE name = 'admin';
    
    IF admin_role_id IS NULL THEN
        RETURN 'Error: Admin role not found';
    END IF;
    
    -- Check if assignment already exists
    SELECT EXISTS(
        SELECT 1 FROM role_assignments 
        WHERE user_id = current_user_id AND role_id = admin_role_id
    ) INTO assignment_exists;
    
    IF assignment_exists THEN
        RETURN 'Admin role already assigned to current user';
    END IF;
    
    -- Create the assignment
    INSERT INTO role_assignments (user_id, role_id, assigned_by, notes)
    VALUES (current_user_id, admin_role_id, current_user_id, 'Self-assigned admin role');
    
    RETURN 'Admin role successfully assigned to current user';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permission
GRANT EXECUTE ON FUNCTION assign_admin_to_current_user() TO authenticated;

-- Call the function to assign admin role
SELECT assign_admin_to_current_user();
