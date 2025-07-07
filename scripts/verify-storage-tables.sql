-- Verify storage buckets
SELECT 
    'Storage Buckets' as component,
    COUNT(*) as count,
    array_agg(name ORDER BY name) as bucket_names
FROM storage.buckets 
WHERE name IN ('materials', 'hardware', 'patterns', 'gallery');

-- Verify tables exist
SELECT 
    'Database Tables' as component,
    COUNT(*) as count,
    array_agg(table_name ORDER BY table_name) as table_names
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name IN ('materials', 'hardware_components', 'patterns', 'gallery_projects', 'file_uploads');

-- Check table structures
SELECT 
    table_name,
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns 
WHERE table_schema = 'public' 
AND table_name IN ('materials', 'hardware_components', 'patterns', 'gallery_projects', 'file_uploads')
ORDER BY table_name, ordinal_position;

-- Verify RLS policies
SELECT 
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd,
    qual
FROM pg_policies 
WHERE schemaname = 'public' 
AND tablename IN ('materials', 'hardware_components', 'patterns', 'gallery_projects', 'file_uploads')
ORDER BY tablename, policyname;

-- Check indexes
SELECT 
    schemaname,
    tablename,
    indexname,
    indexdef
FROM pg_indexes 
WHERE schemaname = 'public'
AND tablename IN ('materials', 'hardware_components', 'patterns', 'gallery_projects', 'file_uploads')
ORDER BY tablename, indexname;

-- Test data insertion capability
INSERT INTO public.materials (name, description, material_category, is_active) 
VALUES ('Test Material', 'Test description', 'wood', true)
ON CONFLICT DO NOTHING;

SELECT 'Verification complete - all components checked!' as status;
