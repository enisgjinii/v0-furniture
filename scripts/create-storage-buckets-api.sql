-- Create storage buckets using Supabase's storage API functions
-- This approach uses the built-in functions provided by Supabase

-- Create materials bucket
SELECT storage.create_bucket('materials', 'Materials for furniture', true);

-- Create hardware bucket
SELECT storage.create_bucket('hardware', 'Hardware components', true);

-- Create patterns bucket
SELECT storage.create_bucket('patterns', 'Wood grain patterns', true);

-- Create gallery bucket
SELECT storage.create_bucket('gallery', 'Project gallery images', true);

-- Update bucket configurations
UPDATE storage.buckets
SET file_size_limit = 52428800, -- 50MB
    allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/jpg']::text[]
WHERE id IN ('materials', 'patterns', 'gallery');

-- Hardware bucket needs larger size limit for 3D models
UPDATE storage.buckets
SET file_size_limit = 104857600, -- 100MB
    allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/jpg', 
                              'model/gltf-binary', 'model/gltf+json', 'application/octet-stream']::text[]
WHERE id = 'hardware';

-- Create RLS policies for all buckets
DO $$
DECLARE
  bucket_name text;
BEGIN
  FOR bucket_name IN SELECT unnest(ARRAY['materials', 'hardware', 'patterns', 'gallery'])
  LOOP
    EXECUTE format('
      CREATE POLICY "Allow public select for %1$s" ON storage.objects
      FOR SELECT USING (bucket_id = ''%1$s'');
      
      CREATE POLICY "Allow authenticated insert for %1$s" ON storage.objects
      FOR INSERT WITH CHECK (bucket_id = ''%1$s'' AND auth.role() = ''authenticated'');
      
      CREATE POLICY "Allow authenticated update for %1$s" ON storage.objects
      FOR UPDATE USING (bucket_id = ''%1$s'' AND auth.role() = ''authenticated'');
      
      CREATE POLICY "Allow authenticated delete for %1$s" ON storage.objects
      FOR DELETE USING (bucket_id = ''%1$s'' AND auth.role() = ''authenticated'');
    ', bucket_name);
  END LOOP;
END $$;

-- Verify buckets were created
SELECT id, name, public, file_size_limit / 1024 / 1024 as size_limit_mb, allowed_mime_types
FROM storage.buckets
WHERE id IN ('materials', 'hardware', 'patterns', 'gallery')
ORDER BY id;
