-- Assign admin role to the current user

DO $$
DECLARE
    current_user_id UUID;
    admin_role_id UUID;
    existing_assignment_id UUID;
BEGIN
    -- Get current user ID
    current_user_id := auth.uid();
    
    IF current_user_id IS NULL THEN
        RAISE EXCEPTION 'No authenticated user found';
    END IF;
    
    -- Get admin role ID
    SELECT id INTO admin_role_id 
    FROM user_roles 
    WHERE name = 'admin';
    
    IF admin_role_id IS NULL THEN
        -- Create admin role if it doesn't exist
        INSERT INTO user_roles (name, description, permissions)
        VALUES ('admin', 'Administrator', '{"all": true}'::jsonb)
        RETURNING id INTO admin_role_id;
        
        RAISE NOTICE 'Created admin role with ID: %', admin_role_id;
    END IF;
    
    -- Check if assignment already exists
    SELECT id INTO existing_assignment_id
    FROM role_assignments
    WHERE user_id = current_user_id AND role_id = admin_role_id;
    
    IF existing_assignment_id IS NULL THEN
        -- Create the assignment
        INSERT INTO role_assignments (user_id, role_id, assigned_by, notes)
        VALUES (current_user_id, admin_role_id, current_user_id, 'Self-assigned admin role');
        
        RAISE NOTICE 'Assigned admin role to user: %', current_user_id;
    ELSE
        RAISE NOTICE 'User already has admin role assigned';
    END IF;
    
    -- Verify the assignment
    IF user_has_role(current_user_id, 'admin') THEN
        RAISE NOTICE 'SUCCESS: User now has admin role';
    ELSE
        RAISE NOTICE 'WARNING: Role assignment may not be working correctly';
    END IF;
END $$;
