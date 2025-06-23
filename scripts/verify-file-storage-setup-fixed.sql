-- Verify file storage setup
SELECT 'Checking file storage tables...' as step;

-- Check if tables exist
SELECT 
    schemaname,
    tablename,
    tableowner,
    hasindexes,
    hasrules,
    hastriggers
FROM pg_tables 
WHERE tablename IN ('file_storage', 'hardware_component_files')
ORDER BY tablename;

SELECT 'Checking table structures...' as step;

-- Check file_storage table structure
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'file_storage' 
ORDER BY ordinal_position;

SELECT 'Checking constraints...' as step;

-- Check constraints
SELECT 
    tc.constraint_name,
    tc.constraint_type,
    tc.table_name,
    kcu.column_name
FROM information_schema.table_constraints tc
JOIN information_schema.key_column_usage kcu 
    ON tc.constraint_name = kcu.constraint_name
WHERE tc.table_name IN ('file_storage', 'hardware_component_files')
ORDER BY tc.table_name, tc.constraint_type;

SELECT 'Checking RLS policies...' as step;

-- Check RLS policies
SELECT 
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd,
    qual,
    with_check
FROM pg_policies 
WHERE tablename IN ('file_storage', 'hardware_component_files')
ORDER BY tablename, policyname;

SELECT 'Checking functions...' as step;

-- Check if function exists
SELECT 
    routine_name,
    routine_type,
    data_type
FROM information_schema.routines 
WHERE routine_name = 'get_hardware_component_files';

SELECT 'Checking sample data...' as step;

-- Check sample data
SELECT 
    bucket_name,
    file_name,
    mime_type,
    file_size,
    created_at
FROM public.file_storage
ORDER BY created_at;

SELECT 'File storage verification complete!' as status;
