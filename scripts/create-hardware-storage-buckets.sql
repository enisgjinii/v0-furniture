-- Create storage buckets for hardware components
-- This script creates the necessary storage buckets and policies for hardware images and models

-- Create hardware-images bucket if it doesn't exist
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'hardware-images',
  'hardware-images',
  true,
  10485760, -- 10MB limit
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']::text[]
)
ON CONFLICT (id) DO NOTHING;

-- Create hardware-models bucket if it doesn't exist
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'hardware-models',
  'hardware-models',
  true,
  52428800, -- 50MB limit
  ARRAY['model/gltf-binary', 'model/gltf+json', 'application/octet-stream', 'model/obj', 'model/stl']::text[]
)
ON CONFLICT (id) DO NOTHING;

-- Create RLS policies for hardware-images bucket
-- Allow authenticated users to upload images
CREATE POLICY "Allow authenticated users to upload hardware images"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'hardware-images');

-- Allow public read access to hardware images
CREATE POLICY "Allow public read access to hardware images"
ON storage.objects
FOR SELECT
TO public
USING (bucket_id = 'hardware-images');

-- Allow authenticated users to update their uploaded images
CREATE POLICY "Allow authenticated users to update hardware images"
ON storage.objects
FOR UPDATE
TO authenticated
USING (bucket_id = 'hardware-images');

-- Allow authenticated users to delete their uploaded images
CREATE POLICY "Allow authenticated users to delete hardware images"
ON storage.objects
FOR DELETE
TO authenticated
USING (bucket_id = 'hardware-images');

-- Create RLS policies for hardware-models bucket
-- Allow authenticated users to upload models
CREATE POLICY "Allow authenticated users to upload hardware models"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'hardware-models');

-- Allow public read access to hardware models
CREATE POLICY "Allow public read access to hardware models"
ON storage.objects
FOR SELECT
TO public
USING (bucket_id = 'hardware-models');

-- Allow authenticated users to update their uploaded models
CREATE POLICY "Allow authenticated users to update hardware models"
ON storage.objects
FOR UPDATE
TO authenticated
USING (bucket_id = 'hardware-models');

-- Allow authenticated users to delete their uploaded models
CREATE POLICY "Allow authenticated users to delete hardware models"
ON storage.objects
FOR DELETE
TO authenticated
USING (bucket_id = 'hardware-models');

-- Grant necessary permissions
GRANT ALL ON storage.buckets TO authenticated;
GRANT ALL ON storage.objects TO authenticated;
