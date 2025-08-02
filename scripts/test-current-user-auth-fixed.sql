-- Test current user authentication and role assignment
SELECT 'Testing current user authentication and roles...' as status;

-- Check current user
SELECT 'Current User Authentication' as test_type;
SELECT 
    auth.uid() as current_user_id,
    auth.role() as current_auth_role;

-- Check if user has roles assigned
SELECT 'User Role Assignments' as test_type;
SELECT 
    user_id,
    role,
    active,
    created_at
FROM public.user_roles 
WHERE user_id = auth.uid()
ORDER BY role;

-- Test role functions
SELECT 'Role Function Tests' as test_type;
SELECT 
    'is_admin_user' as function_name,
    public.is_admin_user(auth.uid()) as result;

SELECT 
    'get_user_role' as function_name,
    public.get_user_role(auth.uid()) as result;

SELECT 
    'user_has_role(admin)' as function_name,
    public.user_has_role(auth.uid(), 'admin') as result;

-- Test edge_options table access
SELECT 'Edge Options Table Access Test' as test_type;
SELECT 
    count(*) as edge_options_count
FROM public.edge_options;

-- Test patterns table access (for material linking)
SELECT 'Patterns Table Access Test' as test_type;
SELECT 
    count(*) as patterns_count
FROM public.patterns 
WHERE active = true;

-- Show some sample patterns for material linking
SELECT 'Sample Patterns for Material Linking' as info_type;
SELECT 
    id,
    name,
    material_id,
    pattern_category,
    active
FROM public.patterns 
WHERE active = true
ORDER BY name
LIMIT 5;

-- If no admin role, assign it
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM public.user_roles 
        WHERE user_id = auth.uid() AND role = 'admin' AND active = true
    ) THEN
        INSERT INTO public.user_roles (user_id, role, active)
        VALUES (auth.uid(), 'admin', true)
        ON CONFLICT (user_id, role) DO UPDATE SET active = true;
        
        RAISE NOTICE 'Admin role assigned to current user: %', auth.uid();
    ELSE
        RAISE NOTICE 'Current user already has admin role: %', auth.uid();
    END IF;
END $$;

-- Final verification
SELECT 'Final Role Verification' as test_type;
SELECT 
    'is_admin_user after assignment' as function_name,
    public.is_admin_user(auth.uid()) as result;
