-- Verify that our custom file storage system is working correctly

-- Check if tables exist and have correct structure
SELECT 'Checking file_storage table...' as step;
SELECT 
    table_name,
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns 
WHERE table_name = 'file_storage' 
    AND table_schema = 'public'
ORDER BY ordinal_position;

SELECT 'Checking hardware_component_files table...' as step;
SELECT 
    table_name,
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns 
WHERE table_name = 'hardware_component_files' 
    AND table_schema = 'public'
ORDER BY ordinal_position;

-- Check RLS policies
SELECT 'Checking RLS policies...' as step;
SELECT 
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd,
    qual
FROM pg_policies 
WHERE tablename IN ('file_storage', 'hardware_component_files')
ORDER BY tablename, policyname;

-- Check if sample data was inserted
SELECT 'Checking sample data...' as step;
SELECT 
    bucket_name,
    file_name,
    mime_type,
    public_url
FROM public.file_storage
ORDER BY created_at;

-- Test the get_hardware_component_files function
SELECT 'Testing get_hardware_component_files function...' as step;
SELECT EXISTS (
    SELECT 1 
    FROM information_schema.routines 
    WHERE routine_name = 'get_hardware_component_files'
        AND routine_schema = 'public'
) as function_exists;

-- Check indexes
SELECT 'Checking indexes...' as step;
SELECT 
    indexname,
    tablename,
    indexdef
FROM pg_indexes 
WHERE tablename IN ('file_storage', 'hardware_component_files')
    AND schemaname = 'public'
ORDER BY tablename, indexname;

SELECT 'File storage system verification complete!' as status;
