-- Create storage bucket for materials with proper RLS policies
-- This script sets up the materials storage bucket with appropriate permissions

-- First, check if the bucket exists and create it if it doesn't
DO $$
BEGIN
    -- Insert the bucket if it doesn't exist
    INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    VALUES (
        'materials',
        'materials',
        true,
        5242880, -- 5MB limit
        ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']
    )
    ON CONFLICT (id) DO UPDATE SET
        public = true,
        file_size_limit = 5242880,
        allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    
    RAISE NOTICE 'Materials bucket created/updated successfully';
EXCEPTION
    WHEN OTHERS THEN
        RAISE NOTICE 'Error creating bucket: %', SQLERRM;
END $$;

-- Create RLS policies for the materials bucket
-- Note: These policies work with Supabase's built-in storage RLS system

-- Policy for authenticated users to upload files
CREATE POLICY IF NOT EXISTS "Authenticated users can upload to materials bucket"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'materials');

-- Policy for authenticated users to update files
CREATE POLICY IF NOT EXISTS "Authenticated users can update materials bucket files"
ON storage.objects
FOR UPDATE
TO authenticated
USING (bucket_id = 'materials');

-- Policy for public read access (since bucket is public)
CREATE POLICY IF NOT EXISTS "Public can view materials bucket files"
ON storage.objects
FOR SELECT
TO public
USING (bucket_id = 'materials');

-- Policy for authenticated users to delete files
CREATE POLICY IF NOT EXISTS "Authenticated users can delete from materials bucket"
ON storage.objects
FOR DELETE
TO authenticated
USING (bucket_id = 'materials');

-- Ensure RLS is enabled on storage.objects (should already be enabled in Supabase)
-- This is just a safety check
DO $$
BEGIN
    ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;
    RAISE NOTICE 'RLS enabled on storage.objects';
EXCEPTION
    WHEN OTHERS THEN
        RAISE NOTICE 'RLS already enabled or error: %', SQLERRM;
END $$;
