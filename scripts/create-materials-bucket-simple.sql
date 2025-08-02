-- Simple approach to create materials bucket
-- This uses Supabase's storage functions which should work better

-- Create the bucket using Supabase's storage API approach
SELECT storage.create_bucket('materials');

-- Update bucket settings
UPDATE storage.buckets 
SET 
    public = true,
    file_size_limit = 5242880,
    allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']
WHERE id = 'materials';
