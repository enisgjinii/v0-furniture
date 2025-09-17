-- Create storage bucket for uploads
INSERT INTO storage.buckets (id, name, public) 
VALUES ('uploads', 'uploads', true)
ON CONFLICT (id) DO NOTHING;

-- Enable RLS on storage.objects
ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;

-- Policy to allow authenticated users to upload files
CREATE POLICY "Allow authenticated users to upload files" ON storage.objects
FOR INSERT WITH CHECK (auth.role() = 'authenticated');

-- Policy to allow public read access to uploaded files
CREATE POLICY "Allow public read access" ON storage.objects
FOR SELECT USING (bucket_id = 'uploads');

-- Policy to allow users to delete files (optional - for admin use)
CREATE POLICY "Allow authenticated users to delete files" ON storage.objects
FOR DELETE USING (auth.role() = 'authenticated');

-- Policy to allow users to update files (optional - for admin use)
CREATE POLICY "Allow authenticated users to update files" ON storage.objects
FOR UPDATE USING (auth.role() = 'authenticated');
