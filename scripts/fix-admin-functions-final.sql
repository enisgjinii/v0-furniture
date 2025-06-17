-- Drop all existing functions with CASCADE to handle dependencies
DROP FUNCTION IF EXISTS set_admin_role(UUID, BOOLEAN) CASCADE;
DROP FUNCTION IF EXISTS is_user_admin(UUID) CASCADE;
DROP FUNCTION IF EXISTS is_user_admin() CASCADE;
DROP FUNCTION IF EXISTS set_user_admin_metadata(UUID, BOOLEAN) CASCADE;

-- Create function to set admin role in role_assignments table
CREATE OR REPLACE FUNCTION set_admin_role(user_id UUID, is_admin BOOLEAN)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    current_user_id UUID;
    current_user_is_admin BOOLEAN := FALSE;
    admin_role_id UUID;
    current_user_email TEXT;
BEGIN
    -- Get the current user ID
    current_user_id := auth.uid();
    
    -- Get current user's email for setles.si check
    SELECT COALESCE(auth.jwt() ->> 'email', '') INTO current_user_email;
    
    -- Check if current user is admin via role assignments
    SELECT EXISTS(
        SELECT 1 
        FROM role_assignments ra
        JOIN user_roles ur ON ra.role_id = ur.id
        WHERE ra.user_id = current_user_id 
        AND ur.name = 'admin'
    ) INTO current_user_is_admin;
    
    -- Also check if user has setles.si email (temporary dev access)
    IF NOT current_user_is_admin AND current_user_email LIKE '%setles.si%' THEN
        current_user_is_admin := TRUE;
    END IF;
    
    -- Only admins can set admin roles
    IF NOT current_user_is_admin THEN
        RAISE EXCEPTION 'Permission denied: Only admins can set admin roles';
    END IF;
    
    -- Get admin role ID
    SELECT id INTO admin_role_id 
    FROM user_roles 
    WHERE name = 'admin' 
    LIMIT 1;
    
    IF admin_role_id IS NULL THEN
        RAISE EXCEPTION 'Admin role not found in user_roles table';
    END IF;
    
    -- Add or remove admin role assignment
    IF is_admin THEN
        -- Add admin role
        INSERT INTO role_assignments (user_id, role_id, assigned_by, notes)
        VALUES (user_id, admin_role_id, current_user_id, 'Admin role granted via admin panel')
        ON CONFLICT (user_id, role_id) DO NOTHING;
        
        -- Also update profile if exists
        UPDATE profiles 
        SET role_id = admin_role_id, updated_at = NOW()
        WHERE id = user_id;
        
    ELSE
        -- Remove admin role
        DELETE FROM role_assignments 
        WHERE user_id = user_id AND role_id = admin_role_id;
        
        -- Update profile to user role if exists
        UPDATE profiles 
        SET role_id = (SELECT id FROM user_roles WHERE name = 'user' LIMIT 1), 
            updated_at = NOW()
        WHERE id = user_id;
    END IF;
    
    -- Log the action
    INSERT INTO admin_activity_logs (user_id, action_type, entity_type, entity_id, details)
    VALUES (
        current_user_id,
        CASE WHEN is_admin THEN 'GRANT_ADMIN' ELSE 'REVOKE_ADMIN' END,
        'user',
        user_id::text,
        jsonb_build_object(
            'target_user_id', user_id,
            'is_admin', is_admin,
            'timestamp', NOW()
        )
    );
    
    RETURN TRUE;
EXCEPTION
    WHEN OTHERS THEN
        RAISE EXCEPTION 'Error setting admin role: %', SQLERRM;
END;
$$;

-- Create function to check if user is admin
CREATE OR REPLACE FUNCTION is_user_admin(check_user_id UUID DEFAULT NULL)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    target_user_id UUID;
    is_admin_result BOOLEAN := FALSE;
    user_email TEXT;
BEGIN
    -- Use provided user_id or current user
    target_user_id := COALESCE(check_user_id, auth.uid());
    
    -- Check via role assignments
    SELECT EXISTS(
        SELECT 1 
        FROM role_assignments ra
        JOIN user_roles ur ON ra.role_id = ur.id
        WHERE ra.user_id = target_user_id 
        AND ur.name = 'admin'
    ) INTO is_admin_result;
    
    -- Check if user has setles.si email (temporary dev access) - only for current user
    IF NOT is_admin_result AND target_user_id = auth.uid() THEN
        SELECT COALESCE(auth.jwt() ->> 'email', '') INTO user_email;
        IF user_email LIKE '%setles.si%' THEN
            is_admin_result := TRUE;
        END IF;
    END IF;
    
    RETURN is_admin_result;
END;
$$;

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION set_admin_role(UUID, BOOLEAN) TO authenticated;
GRANT EXECUTE ON FUNCTION is_user_admin(UUID) TO authenticated;

-- Make dev@setles.si super admin
DO $$
DECLARE
    dev_user_id UUID;
    admin_role_id UUID;
    operator_role_id UUID;
    user_role_id UUID;
BEGIN
    -- Get the user ID for dev@setles.si from auth.users
    SELECT id INTO dev_user_id 
    FROM auth.users 
    WHERE email = 'dev@setles.si' 
    LIMIT 1;
    
    IF dev_user_id IS NULL THEN
        RAISE NOTICE 'User dev@setles.si not found in auth.users table';
        RETURN;
    END IF;
    
    RAISE NOTICE 'Found dev@setles.si with ID: %', dev_user_id;
    
    -- Get role IDs
    SELECT id INTO admin_role_id FROM user_roles WHERE name = 'admin' LIMIT 1;
    SELECT id INTO operator_role_id FROM user_roles WHERE name = 'operator' LIMIT 1;
    SELECT id INTO user_role_id FROM user_roles WHERE name = 'user' LIMIT 1;
    
    -- Assign admin role
    IF admin_role_id IS NOT NULL THEN
        INSERT INTO role_assignments (user_id, role_id, assigned_by, notes)
        VALUES (dev_user_id, admin_role_id, dev_user_id, 'Super admin setup - dev@setles.si')
        ON CONFLICT (user_id, role_id) DO NOTHING;
        
        RAISE NOTICE 'Assigned admin role to dev@setles.si';
    END IF;
    
    -- Assign operator role
    IF operator_role_id IS NOT NULL THEN
        INSERT INTO role_assignments (user_id, role_id, assigned_by, notes)
        VALUES (dev_user_id, operator_role_id, dev_user_id, 'Super admin setup - dev@setles.si')
        ON CONFLICT (user_id, role_id) DO NOTHING;
        
        RAISE NOTICE 'Assigned operator role to dev@setles.si';
    END IF;
    
    -- Assign user role
    IF user_role_id IS NOT NULL THEN
        INSERT INTO role_assignments (user_id, role_id, assigned_by, notes)
        VALUES (dev_user_id, user_role_id, dev_user_id, 'Super admin setup - dev@setles.si')
        ON CONFLICT (user_id, role_id) DO NOTHING;
        
        RAISE NOTICE 'Assigned user role to dev@setles.si';
    END IF;
    
    -- Create or update profile with admin role
    INSERT INTO profiles (id, full_name, role_id, updated_at)
    VALUES (dev_user_id, 'Development Admin', admin_role_id, NOW())
    ON CONFLICT (id) DO UPDATE SET
        full_name = COALESCE(profiles.full_name, 'Development Admin'),
        role_id = admin_role_id,
        updated_at = NOW();
    
    RAISE NOTICE 'Updated profile for dev@setles.si';
    
    -- Log this action
    INSERT INTO admin_activity_logs (user_id, action_type, entity_type, entity_id, details)
    VALUES (
        dev_user_id,
        'GRANT_SUPER_ADMIN',
        'user',
        dev_user_id::text,
        jsonb_build_object(
            'email', 'dev@setles.si',
            'granted_roles', ARRAY['admin', 'operator', 'user'],
            'timestamp', NOW()
        )
    );
    
    RAISE NOTICE 'Super admin privileges granted to dev@setles.si successfully';
    
END $$;

-- Verify the setup
SELECT 
    u.email,
    u.id as user_id,
    p.full_name,
    ur.name as profile_role,
    array_agg(DISTINCT ur2.name) as assigned_roles
FROM auth.users u
LEFT JOIN profiles p ON u.id = p.id
LEFT JOIN user_roles ur ON p.role_id = ur.id
LEFT JOIN role_assignments ra ON u.id = ra.user_id
LEFT JOIN user_roles ur2 ON ra.role_id = ur2.id
WHERE u.email = 'dev@setles.si'
GROUP BY u.email, u.id, p.full_name, ur.name;
