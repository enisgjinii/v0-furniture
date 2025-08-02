-- Check if edge_options table exists
SELECT 
    'Table Existence Check' as check_type,
    table_name,
    table_type
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name = 'edge_options';

-- Verify the edge_options table structure and data
SELECT 'Edge Options Table Structure' as info_type;

-- Check if table exists and show structure
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'edge_options' 
AND table_schema = 'public'
ORDER BY ordinal_position;

-- Check if table exists
SELECT EXISTS (
    SELECT FROM information_schema.tables 
    WHERE table_schema = 'public' 
    AND table_name = 'edge_options'
) as table_exists;

-- Check if table exists and has data
SELECT 
    COUNT(*) as total_records,
    COUNT(CASE WHEN active = true THEN 1 END) as active_records,
    COUNT(CASE WHEN active = false THEN 1 END) as inactive_records
FROM edge_options;

-- Check current data
SELECT 'Current Edge Options Data' as info_type;
SELECT 
    id,
    name,
    material_type,
    color,
    thickness,
    price_per_meter,
    active,
    created_at
FROM public.edge_options 
ORDER BY created_at DESC
LIMIT 10;

-- Show sample data
SELECT 
    id,
    name,
    material_type,
    color,
    thickness,
    price_per_meter,
    active,
    created_at
FROM edge_options 
ORDER BY created_at DESC 
LIMIT 5;

-- Check if user_roles table exists
SELECT 
    'User Roles Table Existence' as check_type,
    table_name,
    table_type
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name = 'user_roles';

-- Check user_roles table structure
SELECT 
    'User Roles Table Structure' as check_type,
    column_name,
    data_type,
    character_maximum_length,
    is_nullable,
    column_default,
    ordinal_position
FROM information_schema.columns 
WHERE table_name = 'user_roles' 
AND table_schema = 'public'
ORDER BY ordinal_position;

-- Check if RLS is enabled on both tables
SELECT 
    'RLS Status' as check_type,
    schemaname,
    tablename,
    rowsecurity as rls_enabled,
    hasrls
FROM pg_tables 
WHERE tablename IN ('edge_options', 'user_roles')
AND schemaname = 'public';

-- Check RLS policies
SELECT 'RLS Policies for edge_options' as info_type;
SELECT 
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd,
    qual
FROM pg_policies 
WHERE tablename = 'edge_options';

-- Check existing policies
SELECT 
    'RLS Policies' as check_type,
    tablename,
    policyname,
    cmd,
    permissive,
    roles
FROM pg_policies 
WHERE tablename IN ('edge_options', 'user_roles')
AND schemaname = 'public';

-- Check if role functions exist
SELECT 
    'Role Functions' as check_type,
    routine_name,
    routine_type,
    data_type as return_type,
    security_type
FROM information_schema.routines 
WHERE routine_schema = 'public' 
AND routine_name IN ('get_user_role', 'is_admin', 'user_has_role', 'is_admin_user');

-- Test admin role function
SELECT is_admin(auth.uid()) as current_user_is_admin;

-- Check current authentication status
SELECT 
    'Authentication Status' as check_type,
    auth.uid() as current_user_id,
    auth.email() as current_email,
    CASE 
        WHEN auth.uid() IS NOT NULL THEN 'authenticated'
        ELSE 'not authenticated'
    END as auth_status;

-- Test role functions if authenticated
SELECT 'Role Function Tests' as info_type;
SELECT 
    'is_admin_user' as function_name,
    public.is_admin_user(auth.uid()) as result
WHERE EXISTS (SELECT 1 FROM information_schema.routines WHERE routine_name = 'is_admin_user' AND routine_schema = 'public');

SELECT 
    'get_user_role' as function_name,
    public.get_user_role(auth.uid()) as result
WHERE EXISTS (SELECT 1 FROM information_schema.routines WHERE routine_name = 'get_user_role' AND routine_schema = 'public');

-- Test edge option creation permissions
SELECT 
    has_table_privilege('edge_options', 'INSERT') as can_insert,
    has_table_privilege('edge_options', 'SELECT') as can_select,
    has_table_privilege('edge_options', 'UPDATE') as can_update,
    has_table_privilege('edge_options', 'DELETE') as can_delete;

-- Test basic select (should work for authenticated users)
SELECT COUNT(*) as edge_options_count FROM edge_options;

-- Count records in both tables
SELECT 'Record Counts' as check_type, 
       'edge_options' as table_name,
       CASE 
           WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'edge_options' AND table_schema = 'public')
           THEN (SELECT count(*)::text FROM public.edge_options)
           ELSE 'table does not exist'
       END as total_records;

SELECT 'Record Counts' as check_type,
       'user_roles' as table_name,
       CASE 
           WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'user_roles' AND table_schema = 'public')
           THEN (SELECT count(*)::text FROM public.user_roles)
           ELSE 'table does not exist'
       END as total_records;

-- Check current user roles
SELECT 'Current User Roles' as info_type;
SELECT 
    user_id,
    role,
    active,
    created_at
FROM public.user_roles 
WHERE user_id = auth.uid()
ORDER BY role;

-- Show sample data from user_roles if it exists and has data
SELECT 
    'Sample User Roles Data' as check_type,
    user_id,
    role,
    active,
    created_at
FROM public.user_roles
WHERE EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'user_roles' AND table_schema = 'public')
ORDER BY created_at DESC
LIMIT 3;

-- Check table constraints
SELECT 
    'Table Constraints' as check_type,
    table_name,
    constraint_name,
    constraint_type
FROM information_schema.table_constraints 
WHERE table_schema = 'public' 
AND table_name IN ('edge_options', 'user_roles')
ORDER BY table_name, constraint_type;

-- Check indexes
SELECT 
    'Table Indexes' as check_type,
    tablename,
    indexname,
    indexdef
FROM pg_indexes 
WHERE schemaname = 'public' 
AND tablename IN ('edge_options', 'user_roles')
ORDER BY tablename, indexname;

-- Show your specific role assignments
SELECT 
    'Your Role Assignments' as check_type,
    user_id,
    role,
    active,
    created_at
FROM public.user_roles 
WHERE user_id = 'a4e79c1c-0386-43e2-92ca-105df9653b7d'::uuid
ORDER BY role;
