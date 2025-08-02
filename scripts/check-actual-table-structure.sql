-- Check if edge_options table exists
SELECT 
    'Table Existence' as check_type,
    table_name,
    table_type
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name IN ('edge_options', 'user_roles', 'patterns');

-- Check the actual structure of all relevant tables
SELECT 'Checking table structures...' as status;

-- Check edge_options table structure
SELECT 'edge_options table structure' as table_info;
SELECT 
    column_name,
    data_type,
    character_maximum_length,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'edge_options' 
AND table_schema = 'public'
ORDER BY ordinal_position;

-- Check user_roles table structure
SELECT 'user_roles table structure' as table_info;
SELECT 
    column_name,
    data_type,
    character_maximum_length,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'user_roles' 
AND table_schema = 'public'
ORDER BY ordinal_position;

-- Check patterns table structure (for material linking)
SELECT 'patterns table structure' as table_info;
SELECT 
    column_name,
    data_type,
    character_maximum_length,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'patterns' 
AND table_schema = 'public'
ORDER BY ordinal_position;

-- Check if tables exist
SELECT 'Table existence check' as check_type;
SELECT 
    table_name,
    table_type
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name IN ('edge_options', 'user_roles', 'patterns')
ORDER BY table_name;

-- Check RLS status
SELECT 'RLS Status' as check_type;
SELECT 
    schemaname,
    tablename,
    rowsecurity
FROM pg_tables 
WHERE schemaname = 'public' 
AND tablename IN ('edge_options', 'user_roles', 'patterns');

-- Check roles table structure if it exists
SELECT 'roles table structure:' as info;
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'roles' 
AND table_schema = 'public'
ORDER BY ordinal_position;

-- Check current user authentication
SELECT 'Current User Info' as info_type;
SELECT 
    auth.uid() as user_id,
    auth.role() as auth_role;

-- Check roles data
SELECT * FROM roles ORDER BY name;

-- Check user_roles data for current user
SELECT 
    ur.*,
    r.name as role_name
FROM user_roles ur
JOIN roles r ON ur.role_id = r.id
WHERE ur.user_id = auth.uid();
