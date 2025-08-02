-- Assign admin, operator, and user roles to specific user UUID
DO $$
DECLARE
    target_user_id UUID := 'a4e79c1c-0386-43e2-92ca-105df9653b7d';
    admin_role_id UUID;
    operator_role_id UUID;
    user_role_id UUID;
    rec RECORD;
BEGIN
    -- Temporarily disable RLS for role assignments
    ALTER TABLE role_assignments DISABLE ROW LEVEL SECURITY;
    
    RAISE NOTICE 'Starting role assignment for user: %', target_user_id;
    
    -- Check if user exists in auth.users
    SELECT id INTO rec FROM auth.users WHERE id = target_user_id;
    IF NOT FOUND THEN
        RAISE NOTICE 'User % not found in auth.users table', target_user_id;
        -- Show available users
        RAISE NOTICE 'Available users:';
        FOR rec IN SELECT id, email FROM auth.users LIMIT 10 LOOP
            RAISE NOTICE 'User ID: %, Email: %', rec.id, rec.email;
        END LOOP;
        RETURN;
    END IF;
    
    RAISE NOTICE 'User found in auth.users';
    
    -- Get role IDs
    SELECT id INTO admin_role_id FROM user_roles WHERE name = 'admin';
    SELECT id INTO operator_role_id FROM user_roles WHERE name = 'operator';
    SELECT id INTO user_role_id FROM user_roles WHERE name = 'user';
    
    IF admin_role_id IS NULL OR operator_role_id IS NULL OR user_role_id IS NULL THEN
        RAISE EXCEPTION 'One or more roles not found in user_roles table';
    END IF;
    
    RAISE NOTICE 'Role IDs found - Admin: %, Operator: %, User: %', admin_role_id, operator_role_id, user_role_id;
    
    -- Insert role assignments (ignore duplicates)
    INSERT INTO role_assignments (user_id, role_id, assigned_by, notes)
    VALUES 
        (target_user_id, admin_role_id, target_user_id, 'Bootstrap admin assignment'),
        (target_user_id, operator_role_id, target_user_id, 'Bootstrap operator assignment'),
        (target_user_id, user_role_id, target_user_id, 'Bootstrap user assignment')
    ON CONFLICT (user_id, role_id) DO NOTHING;
    
    RAISE NOTICE 'Role assignments completed';
    
    -- Verify assignments
    RAISE NOTICE 'Verifying role assignments:';
    FOR rec IN 
        SELECT ur.name as role_name 
        FROM role_assignments ra 
        JOIN user_roles ur ON ra.role_id = ur.id 
        WHERE ra.user_id = target_user_id 
    LOOP
        RAISE NOTICE 'User has role: %', rec.role_name;
    END LOOP;
    
    -- Re-enable RLS
    ALTER TABLE role_assignments ENABLE ROW LEVEL SECURITY;
    
    RAISE NOTICE 'Role assignment completed successfully';
    
EXCEPTION
    WHEN OTHERS THEN
        -- Ensure RLS is re-enabled even if there's an error
        ALTER TABLE role_assignments ENABLE ROW LEVEL SECURITY;
        RAISE EXCEPTION 'Error during role assignment: %', SQLERRM;
END $$;
