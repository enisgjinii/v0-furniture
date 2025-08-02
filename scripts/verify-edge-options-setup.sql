-- Verify the edge options setup is working correctly

-- Check if tables exist and have correct structure
SELECT 'Checking table existence...' as status;

SELECT 
    table_name,
    table_type
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name IN ('user_roles', 'edge_options', 'patterns');

-- Check user_roles table structure
SELECT 'Checking user_roles structure...' as status;
SELECT column_name, data_type, is_nullable 
FROM information_schema.columns 
WHERE table_name = 'user_roles' 
ORDER BY ordinal_position;

-- Check edge_options table structure
SELECT 'Checking edge_options structure...' as status;
SELECT column_name, data_type, is_nullable 
FROM information_schema.columns 
WHERE table_name = 'edge_options' 
ORDER BY ordinal_position;

-- Check if functions exist
SELECT 'Checking functions...' as status;
SELECT routine_name, routine_type 
FROM information_schema.routines 
WHERE routine_schema = 'public' 
AND routine_name IN ('is_admin', 'get_user_role');

-- Check RLS policies
SELECT 'Checking RLS policies...' as status;
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual 
FROM pg_policies 
WHERE tablename IN ('user_roles', 'edge_options');

-- Check current user's role
SELECT 'Checking current user role...' as status;
SELECT 
    ur.role,
    ur.assigned_at,
    u.email
FROM user_roles ur
JOIN auth.users u ON ur.user_id = u.id
WHERE ur.user_id = auth.uid();

-- Test admin function
SELECT 'Testing admin function...' as status;
SELECT is_admin(auth.uid()) as is_current_user_admin;

-- Count records in each table
SELECT 'Counting records...' as status;
SELECT 'user_roles' as table_name, COUNT(*) as record_count FROM user_roles
UNION ALL
SELECT 'edge_options' as table_name, COUNT(*) as record_count FROM edge_options
UNION ALL
SELECT 'patterns' as table_name, COUNT(*) as record_count FROM patterns;

-- Show sample edge options with material links
SELECT 'Sample edge options with material links...' as status;
SELECT 
    eo.name,
    eo.material_id,
    eo.color,
    eo.price_per_meter,
    eo.active,
    p.name as pattern_name,
    p.category as pattern_category
FROM edge_options eo
LEFT JOIN patterns p ON eo.material_id = p.material_id
LIMIT 5;

-- Check for any edge options that reference non-existent materials
SELECT 'Checking for broken material links...' as status;
SELECT 
    eo.name,
    eo.material_id,
    CASE 
        WHEN p.material_id IS NULL AND eo.material_id IS NOT NULL 
        THEN 'BROKEN LINK' 
        ELSE 'OK' 
    END as link_status
FROM edge_options eo
LEFT JOIN patterns p ON eo.material_id = p.material_id
WHERE eo.material_id IS NOT NULL;

SELECT 'Setup verification completed!' as final_status;
