-- Create role checking functions that avoid infinite recursion

-- First, create a simple function to check if a user is admin without RLS
CREATE OR REPLACE FUNCTION public.is_admin_user(check_user_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    -- Direct query without RLS to avoid recursion
    RETURN EXISTS (
        SELECT 1 
        FROM public.user_roles 
        WHERE user_id = check_user_id 
        AND role = 'admin' 
        AND active = true
    );
END;
$$;

-- Create the main is_admin function that uses the helper
CREATE OR REPLACE FUNCTION public.is_admin(check_user_id uuid DEFAULT auth.uid())
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    -- Use the helper function to avoid RLS recursion
    RETURN public.is_admin_user(check_user_id);
END;
$$;

-- Create function to get user role
CREATE OR REPLACE FUNCTION public.get_user_role(check_user_id uuid DEFAULT auth.uid())
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    user_role text;
BEGIN
    -- Get the highest priority role for the user
    SELECT role INTO user_role
    FROM public.user_roles
    WHERE user_id = check_user_id AND active = true
    ORDER BY 
        CASE role
            WHEN 'admin' THEN 1
            WHEN 'operator' THEN 2
            WHEN 'user' THEN 3
            ELSE 4
        END
    LIMIT 1;
    
    RETURN COALESCE(user_role, 'user');
END;
$$;

-- Create function to check if user has specific role
CREATE OR REPLACE FUNCTION public.user_has_role(check_user_id uuid, role_name text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 
        FROM public.user_roles 
        WHERE user_id = check_user_id 
        AND role = role_name 
        AND active = true
    );
END;
$$;

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION public.is_admin_user(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_admin(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_user_role(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.user_has_role(uuid, text) TO authenticated;
