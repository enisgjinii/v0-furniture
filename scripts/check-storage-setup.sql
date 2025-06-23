-- Check if storage schema exists
SELECT schema_name 
FROM information_schema.schemata 
WHERE schema_name = 'storage';

-- Check what tables exist in storage schema
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'storage'
ORDER BY table_name;

-- Check if storage buckets exist and are properly configured
SELECT 
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types,
  created_at
FROM storage.buckets 
WHERE id IN ('hardware-images', 'hardware-models')
ORDER BY id;

-- Check storage objects table structure
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_schema = 'storage' AND table_name = 'objects'
ORDER BY ordinal_position;

-- Check if RLS is enabled on storage.objects
SELECT schemaname, tablename, rowsecurity 
FROM pg_tables 
WHERE schemaname = 'storage' AND tablename = 'objects';

-- List any existing policies on storage.objects (using pg_policies instead)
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
WHERE schemaname = 'storage' AND tablename = 'objects'
ORDER BY tablename, policyname;
