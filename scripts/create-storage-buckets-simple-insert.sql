-- Simple bucket creation without RLS policies (to avoid permission issues)
-- Create buckets only - policies will be handled by Supabase automatically for public buckets

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES 
  ('materials', 'materials', true, 52428800, ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']::text[]),
  ('hardware', 'hardware', true, 104857600, ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'model/gltf-binary', 'model/gltf+json']::text[]),
  ('patterns', 'patterns', true, 52428800, ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']::text[]),
  ('gallery', 'gallery', true, 52428800, ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']::text[])
ON CONFLICT (id) DO NOTHING;

-- Check if buckets were created
SELECT 'Buckets created successfully!' as message, COUNT(*) as bucket_count
FROM storage.buckets 
WHERE id IN ('materials', 'hardware', 'patterns', 'gallery');
