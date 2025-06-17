-- Drop and recreate the function with better admin checking
DROP FUNCTION IF EXISTS set_admin_role(UUID, BOOLEAN) CASCADE;

CREATE OR REPLACE FUNCTION set_admin_role(target_user_id UUID, is_admin BOOLEAN)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    current_user_id UUID;
    current_user_is_admin BOOLEAN := FALSE;
    admin_role_id UUID;
    current_user_email TEXT;
    role_exists BOOLEAN := FALSE;
    debug_info TEXT := '';
BEGIN
    -- Get the current user ID
    current_user_id := auth.uid();
    
    -- Get current user's email from JWT token
    SELECT COALESCE(auth.jwt() ->> 'email', '') INTO current_user_email;
    
    -- Debug info
    debug_info := format('Current user: %s, Email: %s', current_user_id, current_user_email);
    
    -- First check: setles.si email domain (always has admin access)
    IF current_user_email LIKE '%@setles.si' THEN
        current_user_is_admin := TRUE;
        debug_info := debug_info || ' | Admin via setles.si email';
    END IF;
    
    -- Second check: role assignments (if not already admin via email)
    IF NOT current_user_is_admin THEN
        SELECT EXISTS(
            SELECT 1 
            FROM role_assignments ra
            JOIN user_roles ur ON ra.role_id = ur.id
            WHERE ra.user_id = current_user_id 
            AND ur.name = 'admin'
        ) INTO current_user_is_admin;
        
        IF current_user_is_admin THEN
            debug_info := debug_info || ' | Admin via role assignment';
        END IF;
    END IF;
    
    -- Log debug info for troubleshooting
    INSERT INTO admin_activity_logs (user_id, action_type, entity_type, entity_id, details)
    VALUES (
        current_user_id,
        'DEBUG_ADMIN_CHECK',
        'user',
        target_user_id::text,
        jsonb_build_object(
            'debug_info', debug_info,
            'is_admin_result', current_user_is_admin,
            'target_user_id', target_user_id,
            'timestamp', NOW()
        )
    );
    
    -- Only admins can set admin roles
    IF NOT current_user_is_admin THEN
        RAISE EXCEPTION 'Permission denied: Only admins can set admin roles. Debug: %', debug_info;
    END IF;
    
    -- Get admin role ID
    SELECT ur.id INTO admin_role_id 
    FROM user_roles ur
    WHERE ur.name = 'admin' 
    LIMIT 1;
    
    IF admin_role_id IS NULL THEN
        RAISE EXCEPTION 'Admin role not found in user_roles table';
    END IF;
    
    -- Check if role assignment already exists
    SELECT EXISTS(
        SELECT 1 
        FROM role_assignments ra
        WHERE ra.user_id = target_user_id 
        AND ra.role_id = admin_role_id
    ) INTO role_exists;
    
    -- Add or remove admin role assignment
    IF is_admin THEN
        -- Add admin role (only if it doesn't exist)
        IF NOT role_exists THEN
            INSERT INTO role_assignments (user_id, role_id, assigned_by, notes)
            VALUES (target_user_id, admin_role_id, current_user_id, 'Admin role granted via admin panel');
        END IF;
    ELSE
        -- Remove admin role (only if it exists)
        IF role_exists THEN
            DELETE FROM role_assignments 
            WHERE role_assignments.user_id = target_user_id 
            AND role_assignments.role_id = admin_role_id;
        END IF;
    END IF;
    
    -- Log the successful action
    INSERT INTO admin_activity_logs (user_id, action_type, entity_type, entity_id, details)
    VALUES (
        current_user_id,
        CASE WHEN is_admin THEN 'GRANT_ADMIN' ELSE 'REVOKE_ADMIN' END,
        'user',
        target_user_id::text,
        jsonb_build_object(
            'target_user_id', target_user_id,
            'is_admin', is_admin,
            'role_exists_before', role_exists,
            'debug_info', debug_info,
            'timestamp', NOW()
        )
    );
    
    RETURN TRUE;
EXCEPTION
    WHEN OTHERS THEN
        -- Log the error for debugging
        INSERT INTO admin_activity_logs (user_id, action_type, entity_type, entity_id, details)
        VALUES (
            COALESCE(current_user_id, '00000000-0000-0000-0000-000000000000'::UUID),
            'ERROR_ADMIN_CHECK',
            'user',
            COALESCE(target_user_id::text, 'unknown'),
            jsonb_build_object(
                'error_message', SQLERRM,
                'debug_info', debug_info,
                'timestamp', NOW()
            )
        );
        
        RAISE EXCEPTION 'Error setting admin role: %', SQLERRM;
END;
$$;

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION set_admin_role(UUID, BOOLEAN) TO authenticated;

-- Test the function to see debug output
SELECT set_admin_role('a4e79c1c-0386-43e2-92ca-105df9653b7d'::UUID, true) as test_result;

-- Check the debug logs
SELECT 
    action_type,
    details->>'debug_info' as debug_info,
    details->>'is_admin_result' as is_admin_result,
    created_at
FROM admin_activity_logs 
WHERE action_type IN ('DEBUG_ADMIN_CHECK', 'ERROR_ADMIN_CHECK')
ORDER BY created_at DESC 
LIMIT 5;
