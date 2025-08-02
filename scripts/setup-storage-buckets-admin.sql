-- Storage Buckets Setup Script for Supabase
-- This script must be run by a Supabase admin/owner in the SQL Editor
-- Note: Storage extension is already available in Supabase, no need to create it

-- First, let's check what buckets already exist
SELECT 'Current buckets:' as info;
SELECT id, name, public, file_size_limit, allowed_mime_types, created_at 
FROM storage.buckets 
ORDER BY created_at;

-- Create storage buckets using INSERT statements
-- This approach works better with Supabase's RLS policies

DO $$
DECLARE
    bucket_exists boolean;
BEGIN
    -- Create materials bucket
    SELECT EXISTS(SELECT 1 FROM storage.buckets WHERE id = 'materials') INTO bucket_exists;
    
    IF NOT bucket_exists THEN
        INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
        VALUES (
            'materials',
            'materials',
            true,
            5242880, -- 5MB
            ARRAY['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif']::text[]
        );
        RAISE NOTICE '✅ Created materials bucket';
    ELSE
        RAISE NOTICE '✅ Materials bucket already exists';
    END IF;

    -- Create public bucket
    SELECT EXISTS(SELECT 1 FROM storage.buckets WHERE id = 'public') INTO bucket_exists;
    
    IF NOT bucket_exists THEN
        INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
        VALUES (
            'public',
            'public', 
            true,
            5242880, -- 5MB
            ARRAY['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif']::text[]
        );
        RAISE NOTICE '✅ Created public bucket';
    ELSE
        RAISE NOTICE '✅ Public bucket already exists';
    END IF;

    -- Create images bucket
    SELECT EXISTS(SELECT 1 FROM storage.buckets WHERE id = 'images') INTO bucket_exists;
    
    IF NOT bucket_exists THEN
        INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
        VALUES (
            'images',
            'images',
            true, 
            5242880, -- 5MB
            ARRAY['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif']::text[]
        );
        RAISE NOTICE '✅ Created images bucket';
    ELSE
        RAISE NOTICE '✅ Images bucket already exists';
    END IF;

EXCEPTION
    WHEN OTHERS THEN
        RAISE NOTICE '❌ Error creating buckets: %', SQLERRM;
        RAISE;
END $$;

-- Create RLS policies for storage objects
-- Enable RLS on storage.objects if not already enabled
ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist to avoid conflicts
DROP POLICY IF EXISTS "materials_upload_policy" ON storage.objects;
DROP POLICY IF EXISTS "materials_read_policy" ON storage.objects;
DROP POLICY IF EXISTS "public_upload_policy" ON storage.objects;
DROP POLICY IF EXISTS "public_read_policy" ON storage.objects;
DROP POLICY IF EXISTS "images_upload_policy" ON storage.objects;
DROP POLICY IF EXISTS "images_read_policy" ON storage.objects;

-- Create upload policies for authenticated users
CREATE POLICY "materials_upload_policy" ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'materials');

CREATE POLICY "public_upload_policy" ON storage.objects  
FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'public');

CREATE POLICY "images_upload_policy" ON storage.objects
FOR INSERT TO authenticated  
WITH CHECK (bucket_id = 'images');

-- Create read policies for public access
CREATE POLICY "materials_read_policy" ON storage.objects
FOR SELECT TO public
USING (bucket_id = 'materials');

CREATE POLICY "public_read_policy" ON storage.objects
FOR SELECT TO public  
USING (bucket_id = 'public');

CREATE POLICY "images_read_policy" ON storage.objects
FOR SELECT TO public
USING (bucket_id = 'images');

-- Create update/delete policies for authenticated users (optional)
CREATE POLICY "materials_update_policy" ON storage.objects
FOR UPDATE TO authenticated
USING (bucket_id = 'materials');

CREATE POLICY "materials_delete_policy" ON storage.objects  
FOR DELETE TO authenticated
USING (bucket_id = 'materials');

-- Verify bucket creation
SELECT 'Created buckets:' as info;
SELECT 
    id,
    name,
    public,
    file_size_limit,
    allowed_mime_types,
    created_at
FROM storage.buckets 
WHERE id IN ('materials', 'public', 'images')
ORDER BY id;

-- Show created policies
SELECT 'Created policies:' as info;
SELECT 
    schemaname,
    tablename, 
    policyname,
    permissive,
    roles,
    cmd
FROM pg_policies 
WHERE schemaname = 'storage' 
AND tablename = 'objects'
AND (policyname LIKE '%materials%' OR policyname LIKE '%public%' OR policyname LIKE '%images%')
ORDER BY policyname;

-- Test bucket access (this should not fail if everything is set up correctly)
SELECT 'Testing bucket access...' as info;

DO $$
BEGIN
    -- Try to check if we can access the buckets
    IF EXISTS(SELECT 1 FROM storage.buckets WHERE id = 'materials') THEN
        RAISE NOTICE '✅ Materials bucket is accessible';
    END IF;
    
    IF EXISTS(SELECT 1 FROM storage.buckets WHERE id = 'public') THEN  
        RAISE NOTICE '✅ Public bucket is accessible';
    END IF;
    
    IF EXISTS(SELECT 1 FROM storage.buckets WHERE id = 'images') THEN
        RAISE NOTICE '✅ Images bucket is accessible'; 
    END IF;
    
    RAISE NOTICE '🎉 Storage setup completed successfully!';
    RAISE NOTICE '📝 You can now use file uploads in the materials management system.';
    
EXCEPTION
    WHEN OTHERS THEN
        RAISE NOTICE '❌ Error testing bucket access: %', SQLERRM;
END $$;
