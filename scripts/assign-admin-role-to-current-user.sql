-- Assign admin role to the current authenticated user
-- First, let's see who is currently authenticated
SELECT 
    'Current Authentication' as check_type,
    auth.uid() as current_user_id,
    auth.email() as current_email;

-- Insert admin role for current user
INSERT INTO public.user_roles (user_id, role, active)
VALUES (auth.uid(), 'admin', true)
ON CONFLICT (user_id, role) DO UPDATE SET 
    active = true,
    updated_at = now();

-- Insert operator role for current user
INSERT INTO public.user_roles (user_id, role, active)
VALUES (auth.uid(), 'operator', true)
ON CONFLICT (user_id, role) DO UPDATE SET 
    active = true,
    updated_at = now();

-- Insert user role for current user
INSERT INTO public.user_roles (user_id, role, active)
VALUES (auth.uid(), 'user', true)
ON CONFLICT (user_id, role) DO UPDATE SET 
    active = true,
    updated_at = now();

-- Verify the role assignments
SELECT 
    'Role Assignment Results' as check_type,
    user_id,
    role,
    active,
    created_at,
    updated_at
FROM public.user_roles 
WHERE user_id = auth.uid()
ORDER BY role;

-- Test the role functions
SELECT 
    'Role Function Tests' as check_type,
    'is_admin()' as function_name,
    public.is_admin() as result;

SELECT 
    'Role Function Tests' as check_type,
    'get_user_role()' as function_name,
    public.get_user_role() as result;
