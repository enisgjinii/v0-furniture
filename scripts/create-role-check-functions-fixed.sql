-- Drop existing functions to recreate them properly
DROP FUNCTION IF EXISTS public.is_admin_user(uuid) CASCADE;
DROP FUNCTION IF EXISTS public.is_admin(uuid) CASCADE;
DROP FUNCTION IF EXISTS public.get_user_role(uuid) CASCADE;
DROP FUNCTION IF EXISTS public.user_has_role(uuid, text) CASCADE;

-- Create role checking functions (non-recursive)
CREATE OR REPLACE FUNCTION public.is_admin_user(check_user_id uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
    SELECT EXISTS (
        SELECT 1 
        FROM public.user_roles 
        WHERE user_id = check_user_id 
        AND role = 'admin' 
        AND active = true
    );
$$;

CREATE OR REPLACE FUNCTION public.is_admin(check_user_id uuid DEFAULT auth.uid())
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
    SELECT public.is_admin_user(check_user_id);
$$;

CREATE OR REPLACE FUNCTION public.get_user_role(check_user_id uuid DEFAULT auth.uid())
RETURNS text
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
    SELECT COALESCE(
        (SELECT role 
         FROM public.user_roles 
         WHERE user_id = check_user_id AND active = true
         ORDER BY 
             CASE role
                 WHEN 'admin' THEN 1
                 WHEN 'operator' THEN 2
                 WHEN 'user' THEN 3
                 ELSE 4
             END
         LIMIT 1),
        'user'
    );
$$;

CREATE OR REPLACE FUNCTION public.user_has_role(check_user_id uuid, role_name text)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
    SELECT EXISTS (
        SELECT 1 
        FROM public.user_roles 
        WHERE user_id = check_user_id 
        AND role = role_name 
        AND active = true
    );
$$;

-- Grant permissions on functions
GRANT EXECUTE ON FUNCTION public.is_admin_user(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_admin(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_user_role(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.user_has_role(uuid, text) TO authenticated;

-- Test the functions
SELECT 'Function Tests' as test_type;
SELECT 
    'is_admin_user for current user' as test_name,
    public.is_admin_user(auth.uid()) as result;

SELECT 
    'get_user_role for current user' as test_name,
    public.get_user_role(auth.uid()) as result;

-- Show current user's roles
SELECT 'Current User Roles' as info_type;
SELECT 
    user_id,
    role,
    active,
    created_at
FROM public.user_roles 
WHERE user_id = auth.uid()
ORDER BY role;
