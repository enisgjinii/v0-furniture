-- Complete storage bucket setup for materials and hardware images
-- This script creates all necessary storage buckets and policies

-- First, ensure the storage extension is enabled
CREATE EXTENSION IF NOT EXISTS "storage" SCHEMA "extensions";

-- Create product-images bucket for materials (if it doesn't exist)
DO $$
BEGIN
    INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    VALUES (
        'product-images',
        'product-images',
        true,
        10485760, -- 10MB limit
        ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/jpg']::text[]
    );
EXCEPTION WHEN unique_violation THEN
    -- Bucket already exists, update it
    UPDATE storage.buckets 
    SET 
        public = true,
        file_size_limit = 10485760,
        allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/jpg']::text[]
    WHERE id = 'product-images';
END $$;

-- Create hardware-images bucket (if it doesn't exist)
DO $$
BEGIN
    INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    VALUES (
        'hardware-images',
        'hardware-images',
        true,
        10485760, -- 10MB limit
        ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/jpg']::text[]
    );
EXCEPTION WHEN unique_violation THEN
    -- Bucket already exists, update it
    UPDATE storage.buckets 
    SET 
        public = true,
        file_size_limit = 10485760,
        allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/jpg']::text[]
    WHERE id = 'hardware-images';
END $$;

-- Create hardware-models bucket (if it doesn't exist)
DO $$
BEGIN
    INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    VALUES (
        'hardware-models',
        'hardware-models',
        true,
        52428800, -- 50MB limit
        ARRAY['model/gltf-binary', 'model/gltf+json', 'application/octet-stream', 'model/obj', 'model/stl', 'application/json']::text[]
    );
EXCEPTION WHEN unique_violation THEN
    -- Bucket already exists, update it
    UPDATE storage.buckets 
    SET 
        public = true,
        file_size_limit = 52428800,
        allowed_mime_types = ARRAY['model/gltf-binary', 'model/gltf+json', 'application/octet-stream', 'model/obj', 'model/stl', 'application/json']::text[]
    WHERE id = 'hardware-models';
END $$;

-- Drop existing policies to avoid conflicts
DROP POLICY IF EXISTS "Allow authenticated users to upload product images" ON storage.objects;
DROP POLICY IF EXISTS "Allow public read access to product images" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated users to update product images" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated users to delete product images" ON storage.objects;

DROP POLICY IF EXISTS "Allow authenticated users to upload hardware images" ON storage.objects;
DROP POLICY IF EXISTS "Allow public read access to hardware images" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated users to update hardware images" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated users to delete hardware images" ON storage.objects;

DROP POLICY IF EXISTS "Allow authenticated users to upload hardware models" ON storage.objects;
DROP POLICY IF EXISTS "Allow public read access to hardware models" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated users to update hardware models" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated users to delete hardware models" ON storage.objects;

-- Create RLS policies for product-images bucket
CREATE POLICY "Allow authenticated users to upload product images"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'product-images');

CREATE POLICY "Allow public read access to product images"
ON storage.objects
FOR SELECT
TO public
USING (bucket_id = 'product-images');

CREATE POLICY "Allow authenticated users to update product images"
ON storage.objects
FOR UPDATE
TO authenticated
USING (bucket_id = 'product-images');

CREATE POLICY "Allow authenticated users to delete product images"
ON storage.objects
FOR DELETE
TO authenticated
USING (bucket_id = 'product-images');

-- Create RLS policies for hardware-images bucket
CREATE POLICY "Allow authenticated users to upload hardware images"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'hardware-images');

CREATE POLICY "Allow public read access to hardware images"
ON storage.objects
FOR SELECT
TO public
USING (bucket_id = 'hardware-images');

CREATE POLICY "Allow authenticated users to update hardware images"
ON storage.objects
FOR UPDATE
TO authenticated
USING (bucket_id = 'hardware-images');

CREATE POLICY "Allow authenticated users to delete hardware images"
ON storage.objects
FOR DELETE
TO authenticated
USING (bucket_id = 'hardware-images');

-- Create RLS policies for hardware-models bucket
CREATE POLICY "Allow authenticated users to upload hardware models"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'hardware-models');

CREATE POLICY "Allow public read access to hardware models"
ON storage.objects
FOR SELECT
TO public
USING (bucket_id = 'hardware-models');

CREATE POLICY "Allow authenticated users to update hardware models"
ON storage.objects
FOR UPDATE
TO authenticated
USING (bucket_id = 'hardware-models');

CREATE POLICY "Allow authenticated users to delete hardware models"
ON storage.objects
FOR DELETE
TO authenticated
USING (bucket_id = 'hardware-models');

-- Grant necessary permissions
GRANT ALL ON storage.buckets TO authenticated;
GRANT ALL ON storage.objects TO authenticated;
GRANT SELECT ON storage.buckets TO anon;
GRANT SELECT ON storage.objects TO anon;

-- Verify the setup
SELECT 'Storage buckets created/updated:' as status;
SELECT id, name, public, file_size_limit FROM storage.buckets WHERE id IN ('product-images', 'hardware-images', 'hardware-models');

SELECT 'Storage policies created:' as status;
SELECT policyname, tablename FROM pg_policies WHERE tablename = 'objects' AND schemaname = 'storage';

SELECT 'Storage setup complete!' as final_status;
