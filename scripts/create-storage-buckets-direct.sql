-- Create storage buckets by directly inserting into storage.buckets table
-- This is the correct approach for Supabase

-- Insert buckets directly into storage.buckets table
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types, created_at, updated_at)
VALUES 
  ('materials', 'materials', true, 52428800, ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/jpg']::text[], NOW(), NOW()),
  ('hardware', 'hardware', true, 104857600, ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/jpg', 'model/gltf-binary', 'model/gltf+json', 'application/octet-stream']::text[], NOW(), NOW()),
  ('patterns', 'patterns', true, 52428800, ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/jpg']::text[], NOW(), NOW()),
  ('gallery', 'gallery', true, 52428800, ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/jpg']::text[], NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types,
  updated_at = NOW();

-- Enable RLS on storage.objects if not already enabled
ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist to avoid conflicts
DROP POLICY IF EXISTS "Allow public select for materials" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated insert for materials" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated update for materials" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated delete for materials" ON storage.objects;

DROP POLICY IF EXISTS "Allow public select for hardware" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated insert for hardware" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated update for hardware" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated delete for hardware" ON storage.objects;

DROP POLICY IF EXISTS "Allow public select for patterns" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated insert for patterns" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated update for patterns" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated delete for patterns" ON storage.objects;

DROP POLICY IF EXISTS "Allow public select for gallery" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated insert for gallery" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated update for gallery" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated delete for gallery" ON storage.objects;

-- Create RLS policies for materials bucket
CREATE POLICY "Allow public select for materials" ON storage.objects
FOR SELECT USING (bucket_id = 'materials');

CREATE POLICY "Allow authenticated insert for materials" ON storage.objects
FOR INSERT WITH CHECK (bucket_id = 'materials' AND auth.role() = 'authenticated');

CREATE POLICY "Allow authenticated update for materials" ON storage.objects
FOR UPDATE USING (bucket_id = 'materials' AND auth.role() = 'authenticated');

CREATE POLICY "Allow authenticated delete for materials" ON storage.objects
FOR DELETE USING (bucket_id = 'materials' AND auth.role() = 'authenticated');

-- Create RLS policies for hardware bucket
CREATE POLICY "Allow public select for hardware" ON storage.objects
FOR SELECT USING (bucket_id = 'hardware');

CREATE POLICY "Allow authenticated insert for hardware" ON storage.objects
FOR INSERT WITH CHECK (bucket_id = 'hardware' AND auth.role() = 'authenticated');

CREATE POLICY "Allow authenticated update for hardware" ON storage.objects
FOR UPDATE USING (bucket_id = 'hardware' AND auth.role() = 'authenticated');

CREATE POLICY "Allow authenticated delete for hardware" ON storage.objects
FOR DELETE USING (bucket_id = 'hardware' AND auth.role() = 'authenticated');

-- Create RLS policies for patterns bucket
CREATE POLICY "Allow public select for patterns" ON storage.objects
FOR SELECT USING (bucket_id = 'patterns');

CREATE POLICY "Allow authenticated insert for patterns" ON storage.objects
FOR INSERT WITH CHECK (bucket_id = 'patterns' AND auth.role() = 'authenticated');

CREATE POLICY "Allow authenticated update for patterns" ON storage.objects
FOR UPDATE USING (bucket_id = 'patterns' AND auth.role() = 'authenticated');

CREATE POLICY "Allow authenticated delete for patterns" ON storage.objects
FOR DELETE USING (bucket_id = 'patterns' AND auth.role() = 'authenticated');

-- Create RLS policies for gallery bucket
CREATE POLICY "Allow public select for gallery" ON storage.objects
FOR SELECT USING (bucket_id = 'gallery');

CREATE POLICY "Allow authenticated insert for gallery" ON storage.objects
FOR INSERT WITH CHECK (bucket_id = 'gallery' AND auth.role() = 'authenticated');

CREATE POLICY "Allow authenticated update for gallery" ON storage.objects
FOR UPDATE USING (bucket_id = 'gallery' AND auth.role() = 'authenticated');

CREATE POLICY "Allow authenticated delete for gallery" ON storage.objects
FOR DELETE USING (bucket_id = 'gallery' AND auth.role() = 'authenticated');

-- Verify buckets were created
SELECT 
  id, 
  name, 
  public, 
  file_size_limit / 1024 / 1024 as size_limit_mb, 
  array_length(allowed_mime_types, 1) as mime_types_count,
  created_at
FROM storage.buckets
WHERE id IN ('materials', 'hardware', 'patterns', 'gallery')
ORDER BY id;
