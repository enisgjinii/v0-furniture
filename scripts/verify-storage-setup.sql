-- Verify that storage buckets and policies are properly set up

-- Check if storage extension is enabled
SELECT 'Checking storage extension...' as step;
SELECT EXISTS (
    SELECT 1 FROM pg_extension WHERE extname = 'storage'
) as storage_extension_enabled;

-- Check storage buckets
SELECT 'Checking storage buckets...' as step;
SELECT 
    id,
    name,
    public,
    file_size_limit,
    allowed_mime_types
FROM storage.buckets 
WHERE id IN ('product-images', 'hardware-images', 'hardware-models')
ORDER BY id;

-- Check storage policies
SELECT 'Checking storage policies...' as step;
SELECT 
    policyname,
    cmd,
    permissive,
    roles
FROM pg_policies 
WHERE tablename = 'objects' 
    AND schemaname = 'storage'
    AND policyname LIKE '%product images%' 
    OR policyname LIKE '%hardware%'
ORDER BY policyname;

-- Check if we can access storage.objects table
SELECT 'Checking storage.objects access...' as step;
SELECT EXISTS (
    SELECT 1 FROM information_schema.tables 
    WHERE table_schema = 'storage' AND table_name = 'objects'
) as storage_objects_exists;

-- Test basic permissions
SELECT 'Testing storage permissions...' as step;
SELECT 
    has_table_privilege('authenticated', 'storage.buckets', 'SELECT') as buckets_select,
    has_table_privilege('authenticated', 'storage.objects', 'SELECT') as objects_select,
    has_table_privilege('authenticated', 'storage.objects', 'INSERT') as objects_insert;

SELECT 'Storage verification complete!' as status;
