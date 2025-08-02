-- Comprehensive storage bucket verification and setup script
-- This script checks and configures all necessary storage buckets for the furniture application

-- First, let's check what buckets currently exist
DO $$
DECLARE
    bucket_record RECORD;
    bucket_count INTEGER := 0;
BEGIN
    RAISE NOTICE '=== STORAGE BUCKET VERIFICATION ===';
    RAISE NOTICE 'Checking existing storage buckets...';
    
    -- List all existing buckets
    FOR bucket_record IN 
        SELECT id, name, public, file_size_limit, allowed_mime_types, created_at
        FROM storage.buckets 
        ORDER BY name
    LOOP
        bucket_count := bucket_count + 1;
        RAISE NOTICE 'Bucket %: % (ID: %, Public: %, Size Limit: %, MIME Types: %)', 
            bucket_count, bucket_record.name, bucket_record.id, 
            bucket_record.public, bucket_record.file_size_limit, 
            bucket_record.allowed_mime_types;
    END LOOP;
    
    IF bucket_count = 0 THEN
        RAISE NOTICE 'No storage buckets found!';
    ELSE
        RAISE NOTICE 'Total buckets found: %', bucket_count;
    END IF;
END $$;

-- Create or update the materials bucket
DO $$
BEGIN
    RAISE NOTICE '=== MATERIALS BUCKET SETUP ===';
    
    -- Try to insert the materials bucket
    INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types, created_at, updated_at)
    VALUES (
        'materials',
        'materials',
        true,
        5242880, -- 5MB limit
        ARRAY['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'],
        NOW(),
        NOW()
    )
    ON CONFLICT (id) DO UPDATE SET
        public = true,
        file_size_limit = 5242880,
        allowed_mime_types = ARRAY['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'],
        updated_at = NOW();
    
    RAISE NOTICE 'Materials bucket created/updated successfully';
EXCEPTION
    WHEN OTHERS THEN
        RAISE NOTICE 'Error with materials bucket: %', SQLERRM;
END $$;

-- Create or update the public bucket (fallback)
DO $$
BEGIN
    RAISE NOTICE '=== PUBLIC BUCKET SETUP ===';
    
    INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types, created_at, updated_at)
    VALUES (
        'public',
        'public',
        true,
        10485760, -- 10MB limit
        ARRAY['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif', 'application/pdf'],
        NOW(),
        NOW()
    )
    ON CONFLICT (id) DO UPDATE SET
        public = true,
        file_size_limit = 10485760,
        allowed_mime_types = ARRAY['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif', 'application/pdf'],
        updated_at = NOW();
    
    RAISE NOTICE 'Public bucket created/updated successfully';
EXCEPTION
    WHEN OTHERS THEN
        RAISE NOTICE 'Error with public bucket: %', SQLERRM;
END $$;

-- Create or update the images bucket (fallback)
DO $$
BEGIN
    RAISE NOTICE '=== IMAGES BUCKET SETUP ===';
    
    INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types, created_at, updated_at)
    VALUES (
        'images',
        'images',
        true,
        5242880, -- 5MB limit
        ARRAY['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'],
        NOW(),
        NOW()
    )
    ON CONFLICT (id) DO UPDATE SET
        public = true,
        file_size_limit = 5242880,
        allowed_mime_types = ARRAY['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'],
        updated_at = NOW();
    
    RAISE NOTICE 'Images bucket created/updated successfully';
EXCEPTION
    WHEN OTHERS THEN
        RAISE NOTICE 'Error with images bucket: %', SQLERRM;
END $$;

-- Check RLS status on storage.objects
DO $$
DECLARE
    rls_enabled BOOLEAN;
BEGIN
    RAISE NOTICE '=== RLS VERIFICATION ===';
    
    SELECT relrowsecurity INTO rls_enabled
    FROM pg_class 
    WHERE relname = 'objects' AND relnamespace = (SELECT oid FROM pg_namespace WHERE nspname = 'storage');
    
    IF rls_enabled THEN
        RAISE NOTICE 'RLS is ENABLED on storage.objects ✓';
    ELSE
        RAISE NOTICE 'RLS is DISABLED on storage.objects ✗';
        -- Try to enable RLS
        BEGIN
            ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;
            RAISE NOTICE 'RLS enabled successfully on storage.objects ✓';
        EXCEPTION
            WHEN OTHERS THEN
                RAISE NOTICE 'Could not enable RLS: %', SQLERRM;
        END;
    END IF;
END $$;

-- Check existing RLS policies
DO $$
DECLARE
    policy_record RECORD;
    policy_count INTEGER := 0;
BEGIN
    RAISE NOTICE '=== RLS POLICIES VERIFICATION ===';
    RAISE NOTICE 'Checking existing RLS policies on storage.objects...';
    
    FOR policy_record IN 
        SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
        FROM pg_policies 
        WHERE schemaname = 'storage' AND tablename = 'objects'
        ORDER BY policyname
    LOOP
        policy_count := policy_count + 1;
        RAISE NOTICE 'Policy %: % (Command: %, Roles: %)', 
            policy_count, policy_record.policyname, policy_record.cmd, policy_record.roles;
    END LOOP;
    
    IF policy_count = 0 THEN
        RAISE NOTICE 'No RLS policies found on storage.objects';
    ELSE
        RAISE NOTICE 'Total policies found: %', policy_count;
    END IF;
END $$;

-- Create essential RLS policies if they don't exist
DO $$
BEGIN
    RAISE NOTICE '=== CREATING RLS POLICIES ===';
    
    -- Policy for authenticated users to upload files
    BEGIN
        CREATE POLICY "Authenticated users can upload files" ON storage.objects
        FOR INSERT TO authenticated
        WITH CHECK (bucket_id IN ('materials', 'public', 'images'));
        RAISE NOTICE 'Created upload policy for authenticated users ✓';
    EXCEPTION
        WHEN duplicate_object THEN
            RAISE NOTICE 'Upload policy already exists ✓';
        WHEN OTHERS THEN
            RAISE NOTICE 'Error creating upload policy: %', SQLERRM;
    END;
    
    -- Policy for public read access
    BEGIN
        CREATE POLICY "Public can view files" ON storage.objects
        FOR SELECT TO public
        USING (bucket_id IN ('materials', 'public', 'images'));
        RAISE NOTICE 'Created public read policy ✓';
    EXCEPTION
        WHEN duplicate_object THEN
            RAISE NOTICE 'Public read policy already exists ✓';
        WHEN OTHERS THEN
            RAISE NOTICE 'Error creating public read policy: %', SQLERRM;
    END;
    
    -- Policy for authenticated users to update files
    BEGIN
        CREATE POLICY "Authenticated users can update files" ON storage.objects
        FOR UPDATE TO authenticated
        USING (bucket_id IN ('materials', 'public', 'images'));
        RAISE NOTICE 'Created update policy for authenticated users ✓';
    EXCEPTION
        WHEN duplicate_object THEN
            RAISE NOTICE 'Update policy already exists ✓';
        WHEN OTHERS THEN
            RAISE NOTICE 'Error creating update policy: %', SQLERRM;
    END;
    
    -- Policy for authenticated users to delete files
    BEGIN
        CREATE POLICY "Authenticated users can delete files" ON storage.objects
        FOR DELETE TO authenticated
        USING (bucket_id IN ('materials', 'public', 'images'));
        RAISE NOTICE 'Created delete policy for authenticated users ✓';
    EXCEPTION
        WHEN duplicate_object THEN
            RAISE NOTICE 'Delete policy already exists ✓';
        WHEN OTHERS THEN
            RAISE NOTICE 'Error creating delete policy: %', SQLERRM;
    END;
END $$;

-- Final verification - list all buckets again
DO $$
DECLARE
    bucket_record RECORD;
    bucket_count INTEGER := 0;
BEGIN
    RAISE NOTICE '=== FINAL VERIFICATION ===';
    RAISE NOTICE 'Final bucket configuration:';
    
    FOR bucket_record IN 
        SELECT id, name, public, file_size_limit, allowed_mime_types
        FROM storage.buckets 
        ORDER BY name
    LOOP
        bucket_count := bucket_count + 1;
        RAISE NOTICE 'Bucket %: % (Public: %, Size: %MB, Types: %)', 
            bucket_count, bucket_record.name, bucket_record.public, 
            ROUND(bucket_record.file_size_limit::NUMERIC / 1048576, 1),
            array_length(bucket_record.allowed_mime_types, 1);
    END LOOP;
    
    RAISE NOTICE 'Storage setup complete! Total buckets: %', bucket_count;
    
    -- Check if we have the essential buckets
    IF EXISTS (SELECT 1 FROM storage.buckets WHERE name = 'materials') THEN
        RAISE NOTICE '✓ Materials bucket is ready';
    ELSE
        RAISE NOTICE '✗ Materials bucket is missing';
    END IF;
    
    IF EXISTS (SELECT 1 FROM storage.buckets WHERE name = 'public') THEN
        RAISE NOTICE '✓ Public bucket is ready';
    ELSE
        RAISE NOTICE '✗ Public bucket is missing';
    END IF;
    
    IF EXISTS (SELECT 1 FROM storage.buckets WHERE name = 'images') THEN
        RAISE NOTICE '✓ Images bucket is ready';
    ELSE
        RAISE NOTICE '✗ Images bucket is missing';
    END IF;
END $$;
