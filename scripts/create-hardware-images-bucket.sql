-- Create storage bucket for hardware component images
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'hardware-images',
  'hardware-images',
  true,
  10485760, -- 10MB limit for images
  ARRAY['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml']
)
ON CONFLICT (id) DO UPDATE SET
  public = true,
  file_size_limit = 10485760,
  allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml'];

-- Drop existing policies if they exist (to avoid conflicts)
DROP POLICY IF EXISTS "Allow authenticated users to upload hardware images" ON storage.objects;
DROP POLICY IF EXISTS "Allow public read access to hardware images" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated users to update hardware images" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated users to delete hardware images" ON storage.objects;

-- Policy to allow authenticated users to upload hardware images
CREATE POLICY "Allow authenticated users to upload hardware images" 
ON storage.objects
FOR INSERT 
WITH CHECK (
  bucket_id = 'hardware-images' 
  AND auth.role() = 'authenticated'
);

-- Policy to allow public read access to hardware images
CREATE POLICY "Allow public read access to hardware images" 
ON storage.objects
FOR SELECT 
USING (bucket_id = 'hardware-images');

-- Policy to allow authenticated users to update hardware images
CREATE POLICY "Allow authenticated users to update hardware images" 
ON storage.objects
FOR UPDATE 
USING (
  bucket_id = 'hardware-images' 
  AND auth.role() = 'authenticated'
);

-- Policy to allow authenticated users to delete hardware images
CREATE POLICY "Allow authenticated users to delete hardware images" 
ON storage.objects
FOR DELETE 
USING (
  bucket_id = 'hardware-images' 
  AND auth.role() = 'authenticated'
);
