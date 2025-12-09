-- Fix Storage Bucket RLS Policies for hardware-models and hardware-images
-- Run this in Supabase SQL Editor

-- First, check if the buckets exist and create them if not
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES 
  ('hardware-models', 'hardware-models', true, 52428800, ARRAY['model/gltf-binary', 'application/octet-stream']::text[]),
  ('hardware-images', 'hardware-images', true, 10485760, ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']::text[])
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Drop existing policies if they exist (to recreate them correctly)
DROP POLICY IF EXISTS "Allow public read access to hardware-models" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated uploads to hardware-models" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated updates to hardware-models" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated deletes to hardware-models" ON storage.objects;

DROP POLICY IF EXISTS "Allow public read access to hardware-images" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated uploads to hardware-images" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated updates to hardware-images" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated deletes to hardware-images" ON storage.objects;

-- Create policies for hardware-models bucket
-- Public read access
CREATE POLICY "Allow public read access to hardware-models"
ON storage.objects FOR SELECT
USING (bucket_id = 'hardware-models');

-- Authenticated users can upload
CREATE POLICY "Allow authenticated uploads to hardware-models"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'hardware-models');

-- Authenticated users can update their uploads
CREATE POLICY "Allow authenticated updates to hardware-models"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'hardware-models');

-- Authenticated users can delete
CREATE POLICY "Allow authenticated deletes to hardware-models"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'hardware-models');

-- Create policies for hardware-images bucket
-- Public read access
CREATE POLICY "Allow public read access to hardware-images"
ON storage.objects FOR SELECT
USING (bucket_id = 'hardware-images');

-- Authenticated users can upload
CREATE POLICY "Allow authenticated uploads to hardware-images"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'hardware-images');

-- Authenticated users can update their uploads
CREATE POLICY "Allow authenticated updates to hardware-images"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'hardware-images');

-- Authenticated users can delete
CREATE POLICY "Allow authenticated deletes to hardware-images"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'hardware-images');

-- Verify the buckets and policies were created
SELECT id, name, public FROM storage.buckets WHERE id IN ('hardware-models', 'hardware-images');
