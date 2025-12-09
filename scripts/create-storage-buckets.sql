-- Create storage buckets for hardware components
-- Run this script in Supabase SQL Editor

-- Create hardware-models bucket if it doesn't exist
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'hardware-models',
  'hardware-models',
  true,
  52428800, -- 50MB limit
  ARRAY['model/gltf-binary', 'model/gltf+json', 'application/octet-stream']::text[]
)
ON CONFLICT (id) DO UPDATE SET
  public = true,
  file_size_limit = 52428800;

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
  public = true,
  file_size_limit = 10485760;

-- Enable public read access for hardware-models bucket
CREATE POLICY IF NOT EXISTS "Public read access for hardware-models"
ON storage.objects FOR SELECT
USING (bucket_id = 'hardware-models');

-- Enable authenticated upload for hardware-models bucket
CREATE POLICY IF NOT EXISTS "Authenticated users can upload hardware models"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'hardware-models' AND auth.role() = 'authenticated');

-- Enable authenticated update for hardware-models bucket
CREATE POLICY IF NOT EXISTS "Authenticated users can update hardware models"
ON storage.objects FOR UPDATE
USING (bucket_id = 'hardware-models' AND auth.role() = 'authenticated');

-- Enable authenticated delete for hardware-models bucket
CREATE POLICY IF NOT EXISTS "Authenticated users can delete hardware models"
ON storage.objects FOR DELETE
USING (bucket_id = 'hardware-models' AND auth.role() = 'authenticated');

-- Enable public read access for hardware-images bucket
CREATE POLICY IF NOT EXISTS "Public read access for hardware-images"
ON storage.objects FOR SELECT
USING (bucket_id = 'hardware-images');

-- Enable authenticated upload for hardware-images bucket
CREATE POLICY IF NOT EXISTS "Authenticated users can upload hardware images"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'hardware-images' AND auth.role() = 'authenticated');

-- Enable authenticated update for hardware-images bucket
CREATE POLICY IF NOT EXISTS "Authenticated users can update hardware images"
ON storage.objects FOR UPDATE
USING (bucket_id = 'hardware-images' AND auth.role() = 'authenticated');

-- Enable authenticated delete for hardware-images bucket
CREATE POLICY IF NOT EXISTS "Authenticated users can delete hardware images"
ON storage.objects FOR DELETE
USING (bucket_id = 'hardware-images' AND auth.role() = 'authenticated');

-- Verify buckets were created
SELECT id, name, public, file_size_limit FROM storage.buckets 
WHERE id IN ('hardware-models', 'hardware-images');
