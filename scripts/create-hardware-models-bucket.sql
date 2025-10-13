-- Create storage bucket for hardware 3D models
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'hardware-models',
  'hardware-models',
  true,
  52428800, -- 50MB limit for 3D models
  ARRAY['model/gltf-binary', 'model/gltf+json', 'application/octet-stream']
)
ON CONFLICT (id) DO NOTHING;

-- Enable RLS on storage.objects for hardware-models bucket
ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;

-- Policy to allow authenticated users to upload hardware models
CREATE POLICY "Allow authenticated users to upload hardware models" 
ON storage.objects
FOR INSERT 
WITH CHECK (
  bucket_id = 'hardware-models' 
  AND auth.role() = 'authenticated'
);

-- Policy to allow public read access to hardware models
CREATE POLICY "Allow public read access to hardware models" 
ON storage.objects
FOR SELECT 
USING (bucket_id = 'hardware-models');

-- Policy to allow authenticated users to update hardware models
CREATE POLICY "Allow authenticated users to update hardware models" 
ON storage.objects
FOR UPDATE 
USING (
  bucket_id = 'hardware-models' 
  AND auth.role() = 'authenticated'
);

-- Policy to allow authenticated users to delete hardware models
CREATE POLICY "Allow authenticated users to delete hardware models" 
ON storage.objects
FOR DELETE 
USING (
  bucket_id = 'hardware-models' 
  AND auth.role() = 'authenticated'
);
