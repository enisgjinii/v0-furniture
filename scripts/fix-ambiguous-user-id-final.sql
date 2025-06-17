-- Drop and recreate the function with properly qualified column references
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
BEGIN
    -- Get the current user ID
    current_user_id := auth.uid();
    
    -- Get current user's email for setles.si check
    SELECT COALESCE(auth.jwt() ->> 'email', '') INTO current_user_email;
    
    -- Check if current user is admin via role assignments (with fully qualified columns)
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
    
    -- Log the action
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
            'timestamp', NOW()
        )
    );
    
    RETURN TRUE;
EXCEPTION
    WHEN OTHERS THEN
        RAISE EXCEPTION 'Error setting admin role: %', SQLERRM;
END;
$$;

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION set_admin_role(UUID, BOOLEAN) TO authenticated;

-- Test the function with the dev user
SELECT set_admin_role('a4e79c1c-0386-43e2-92ca-105df9653b7d'::UUID, true) as test_result;
