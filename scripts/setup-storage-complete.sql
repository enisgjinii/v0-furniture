-- Complete storage setup for hardware components
-- This script ensures storage is properly configured

-- First, check if storage extension is enabled
CREATE EXTENSION IF NOT EXISTS "storage" SCHEMA "storage";

-- Enable RLS on storage.objects if not already enabled
ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;

-- Drop existing policies to avoid conflicts
DROP POLICY IF EXISTS "Allow authenticated users to upload hardware images" ON storage.objects;
DROP POLICY IF EXISTS "Allow public read access to hardware images" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated users to update hardware images" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated users to delete hardware images" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated users to upload hardware models" ON storage.objects;
DROP POLICY IF EXISTS "Allow public read access to hardware models" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated users to update hardware models" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated users to delete hardware models" ON storage.objects;

-- Create hardware-images bucket if it doesn't exist
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'hardware-images',
  'hardware-images',
  true,
  10485760, -- 10MB limit
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']::text[]
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Create hardware-models bucket if it doesn't exist
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'hardware-models',
  'hardware-models',
  true,
  52428800, -- 50MB limit
  ARRAY['model/gltf-binary', 'model/gltf+json', 'application/octet-stream', 'model/obj', 'model/stl']::text[]
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Create comprehensive policies for hardware-images bucket
CREATE POLICY "hardware_images_insert_policy"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'hardware-images');

CREATE POLICY "hardware_images_select_policy"
ON storage.objects
FOR SELECT
TO public
USING (bucket_id = 'hardware-images');

CREATE POLICY "hardware_images_update_policy"
ON storage.objects
FOR UPDATE
TO authenticated
USING (bucket_id = 'hardware-images');

CREATE POLICY "hardware_images_delete_policy"
ON storage.objects
FOR DELETE
TO authenticated
USING (bucket_id = 'hardware-images');

-- Create comprehensive policies for hardware-models bucket
CREATE POLICY "hardware_models_insert_policy"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'hardware-models');

CREATE POLICY "hardware_models_select_policy"
ON storage.objects
FOR SELECT
TO public
USING (bucket_id = 'hardware-models');

CREATE POLICY "hardware_models_update_policy"
ON storage.objects
FOR UPDATE
TO authenticated
USING (bucket_id = 'hardware-models');

CREATE POLICY "hardware_models_delete_policy"
ON storage.objects
FOR DELETE
TO authenticated
USING (bucket_id = 'hardware-models');

-- Grant necessary permissions
GRANT USAGE ON SCHEMA storage TO authenticated, anon;
GRANT ALL ON storage.buckets TO authenticated;
GRANT ALL ON storage.objects TO authenticated;
GRANT SELECT ON storage.buckets TO anon;
GRANT SELECT ON storage.objects TO anon;

-- Verify setup
SELECT 'Storage buckets created:' as status;
SELECT id, name, public, file_size_limit FROM storage.buckets WHERE id IN ('hardware-images', 'hardware-models');

SELECT 'Storage policies created:' as status;
SELECT schemaname, tablename, policyname, cmd 
FROM pg_policies 
WHERE schemaname = 'storage' AND tablename = 'objects' 
AND policyname LIKE '%hardware_%'
ORDER BY policyname;
