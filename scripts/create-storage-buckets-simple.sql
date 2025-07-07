-- Create storage buckets for the furniture application
-- This script creates the necessary storage buckets with proper configuration

-- Create materials bucket for material images and textures
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'materials',
  'materials',
  true,
  52428800, -- 50MB
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/jpg']
) ON CONFLICT (id) DO NOTHING;

-- Create hardware bucket for hardware component images and 3D models
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'hardware',
  'hardware',
  true,
  104857600, -- 100MB for 3D models
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/jpg', 'model/gltf-binary', 'model/gltf+json', 'application/octet-stream']
) ON CONFLICT (id) DO NOTHING;

-- Create patterns bucket for wood grain patterns and textures
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'patterns',
  'patterns',
  true,
  52428800, -- 50MB
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/jpg']
) ON CONFLICT (id) DO NOTHING;

-- Create gallery bucket for user-generated content and project images
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'gallery',
  'gallery',
  true,
  52428800, -- 50MB
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/jpg']
) ON CONFLICT (id) DO NOTHING;

-- Enable RLS on storage.objects
ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for storage.objects

-- Policy: Allow authenticated users to upload files
CREATE POLICY "Allow authenticated uploads" ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (true);

-- Policy: Allow public read access to all files
CREATE POLICY "Allow public downloads" ON storage.objects
FOR SELECT TO public
USING (true);

-- Policy: Allow authenticated users to update their own files
CREATE POLICY "Allow authenticated updates" ON storage.objects
FOR UPDATE TO authenticated
USING (auth.uid()::text = (storage.foldername(name))[1] OR auth.jwt() ->> 'role' = 'admin');

-- Policy: Allow authenticated users to delete their own files or admins to delete any
CREATE POLICY "Allow authenticated deletes" ON storage.objects
FOR DELETE TO authenticated
USING (auth.uid()::text = (storage.foldername(name))[1] OR auth.jwt() ->> 'role' = 'admin');

-- Grant necessary permissions
GRANT ALL ON storage.objects TO authenticated;
GRANT SELECT ON storage.objects TO public;

-- Verify the buckets were created
SELECT 
  'Storage setup completed. Buckets created: ' || COUNT(*) as result
FROM storage.buckets 
WHERE id IN ('materials', 'hardware', 'patterns', 'gallery');
