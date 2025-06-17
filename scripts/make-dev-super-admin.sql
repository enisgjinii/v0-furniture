-- Make dev@setles.si a super admin with all privileges

-- First, let's find the user ID for dev@setles.si
DO $$
DECLARE
    dev_user_id UUID;
    admin_role_id UUID;
    operator_role_id UUID;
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
    
    -- Get admin role ID
    SELECT id INTO admin_role_id 
    FROM user_roles 
    WHERE name = 'admin' 
    LIMIT 1;
    
    -- Get operator role ID  
    SELECT id INTO operator_role_id 
    FROM user_roles 
    WHERE name = 'operator' 
    LIMIT 1;
    
    -- Set admin flag in app_metadata (this requires admin service role)
    -- We'll do this via a function call
    PERFORM set_user_admin_metadata(dev_user_id, true);
    
    -- Ensure user has admin role assignment
    IF admin_role_id IS NOT NULL THEN
        INSERT INTO role_assignments (user_id, role_id, assigned_by, notes)
        VALUES (dev_user_id, admin_role_id, dev_user_id, 'Super admin setup')
        ON CONFLICT (user_id, role_id) DO NOTHING;
        
        RAISE NOTICE 'Assigned admin role to dev@setles.si';
    END IF;
    
    -- Also assign operator role for completeness
    IF operator_role_id IS NOT NULL THEN
        INSERT INTO role_assignments (user_id, role_id, assigned_by, notes)
        VALUES (dev_user_id, operator_role_id, dev_user_id, 'Super admin setup')
        ON CONFLICT (user_id, role_id) DO NOTHING;
        
        RAISE NOTICE 'Assigned operator role to dev@setles.si';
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
            'granted_roles', ARRAY['admin', 'operator'],
            'timestamp', NOW()
        )
    );
    
    RAISE NOTICE 'Super admin privileges granted to dev@setles.si successfully';
    
END $$;

-- Create a function to set user admin metadata (if it doesn't exist)
CREATE OR REPLACE FUNCTION set_user_admin_metadata(target_user_id UUID, is_admin BOOLEAN)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    -- This function would normally update auth.users app_metadata
    -- Since we can't directly modify auth.users from SQL, we'll use a workaround
    -- The app will need to handle this via the admin API
    
    -- For now, we'll just return true and handle this in the application
    RETURN true;
EXCEPTION
    WHEN OTHERS THEN
        RETURN false;
END;
$$;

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
