-- Create storage buckets for hardware components
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES 
  ('hardware-images', 'hardware-images', true, 10485760, ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']),
  ('hardware-models', 'hardware-models', true, 52428800, ARRAY['application/octet-stream', 'model/gltf-binary', 'model/gltf+json'])
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Set up RLS policies for hardware-images bucket
INSERT INTO storage.policies (id, bucket_id, name, definition, check_definition, command)
VALUES 
  ('hardware-images-select', 'hardware-images', 'Allow public read access', 'true', 'true', 'SELECT'),
  ('hardware-images-insert', 'hardware-images', 'Allow admin upload', 'auth.uid() IS NOT NULL', 'auth.uid() IS NOT NULL', 'INSERT'),
  ('hardware-images-update', 'hardware-images', 'Allow admin update', 'auth.uid() IS NOT NULL', 'auth.uid() IS NOT NULL', 'UPDATE'),
  ('hardware-images-delete', 'hardware-images', 'Allow admin delete', 'auth.uid() IS NOT NULL', 'auth.uid() IS NOT NULL', 'DELETE')
ON CONFLICT (id) DO UPDATE SET
  definition = EXCLUDED.definition,
  check_definition = EXCLUDED.check_definition;

-- Set up RLS policies for hardware-models bucket
INSERT INTO storage.policies (id, bucket_id, name, definition, check_definition, command)
VALUES 
  ('hardware-models-select', 'hardware-models', 'Allow public read access', 'true', 'true', 'SELECT'),
  ('hardware-models-insert', 'hardware-models', 'Allow admin upload', 'auth.uid() IS NOT NULL', 'auth.uid() IS NOT NULL', 'INSERT'),
  ('hardware-models-update', 'hardware-models', 'Allow admin update', 'auth.uid() IS NOT NULL', 'auth.uid() IS NOT NULL', 'UPDATE'),
  ('hardware-models-delete', 'hardware-models', 'Allow admin delete', 'auth.uid() IS NOT NULL', 'auth.uid() IS NOT NULL', 'DELETE')
ON CONFLICT (id) DO UPDATE SET
  definition = EXCLUDED.definition,
  check_definition = EXCLUDED.check_definition;
