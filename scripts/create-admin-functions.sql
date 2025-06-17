-- Create function to set admin role in app_metadata
CREATE OR REPLACE FUNCTION set_admin_role(user_id UUID, is_admin BOOLEAN)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    current_user_id UUID;
    current_user_is_admin BOOLEAN := FALSE;
BEGIN
    -- Get the current user ID
    current_user_id := auth.uid();
    
    -- Check if current user is admin via role assignments
    SELECT EXISTS(
        SELECT 1 
        FROM role_assignments ra
        JOIN user_roles ur ON ra.role_id = ur.id
        WHERE ra.user_id = current_user_id 
        AND ur.name = 'admin'
    ) INTO current_user_is_admin;
    
    -- Also check legacy admin status
    IF NOT current_user_is_admin THEN
        SELECT COALESCE((auth.jwt() ->> 'app_metadata')::jsonb ->> 'is_admin', 'false')::boolean
        INTO current_user_is_admin;
    END IF;
    
    -- Check if user has setles.si email (temporary dev access)
    IF NOT current_user_is_admin THEN
        SELECT COALESCE(auth.jwt() ->> 'email', '') LIKE '%setles.si%'
        INTO current_user_is_admin;
    END IF;
    
    -- Only admins can set admin roles
    IF NOT current_user_is_admin THEN
        RAISE EXCEPTION 'Permission denied: Only admins can set admin roles';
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
    
    -- Note: We cannot directly update auth.users from SQL
    -- This function serves as a permission check and audit log
    -- The actual app_metadata update must be done via the Admin API
    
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
    
    -- If not found in role assignments, check legacy app_metadata
    IF NOT is_admin_result AND target_user_id = auth.uid() THEN
        SELECT COALESCE((auth.jwt() ->> 'app_metadata')::jsonb ->> 'is_admin', 'false')::boolean
        INTO is_admin_result;
    END IF;
    
    -- Check if user has setles.si email (temporary dev access)
    IF NOT is_admin_result AND target_user_id = auth.uid() THEN
        SELECT COALESCE(auth.jwt() ->> 'email', '') LIKE '%setles.si%'
        INTO is_admin_result;
    END IF;
    
    RETURN is_admin_result;
END;
$$;

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION set_admin_role(UUID, BOOLEAN) TO authenticated;
GRANT EXECUTE ON FUNCTION is_user_admin(UUID) TO authenticated;
