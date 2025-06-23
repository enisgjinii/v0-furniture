-- Create our own file storage system without Supabase storage extension
-- This replaces the need for storage.buckets and storage.objects

-- Create file_storage table to track uploaded files
CREATE TABLE IF NOT EXISTS public.file_storage (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    bucket_name VARCHAR(255) NOT NULL,
    file_path TEXT NOT NULL,
    file_name TEXT NOT NULL,
    file_size BIGINT NOT NULL,
    mime_type VARCHAR(255) NOT NULL,
    public_url TEXT,
    metadata JSONB DEFAULT '{}',
    uploaded_by UUID REFERENCES auth.users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    -- Add unique constraint for file path within bucket
    UNIQUE(bucket_name, file_path)
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_file_storage_bucket ON public.file_storage(bucket_name);
CREATE INDEX IF NOT EXISTS idx_file_storage_uploaded_by ON public.file_storage(uploaded_by);
CREATE INDEX IF NOT EXISTS idx_file_storage_created_at ON public.file_storage(created_at);
CREATE INDEX IF NOT EXISTS idx_file_storage_path ON public.file_storage(file_path);

-- Enable RLS
ALTER TABLE public.file_storage ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Users can upload files" ON public.file_storage;
DROP POLICY IF EXISTS "Public can view files" ON public.file_storage;
DROP POLICY IF EXISTS "Users can update their files" ON public.file_storage;
DROP POLICY IF EXISTS "Users can delete their files" ON public.file_storage;

-- Create RLS policies
CREATE POLICY "Users can upload files" ON public.file_storage
    FOR INSERT TO authenticated
    WITH CHECK (uploaded_by = auth.uid());

CREATE POLICY "Public can view files" ON public.file_storage
    FOR SELECT TO public
    USING (true);

CREATE POLICY "Users can update their files" ON public.file_storage
    FOR UPDATE TO authenticated
    USING (uploaded_by = auth.uid());

CREATE POLICY "Users can delete their files" ON public.file_storage
    FOR DELETE TO authenticated
    USING (uploaded_by = auth.uid());

-- Create hardware_component_files junction table
CREATE TABLE IF NOT EXISTS public.hardware_component_files (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    hardware_component_id UUID NOT NULL,
    file_id UUID NOT NULL REFERENCES public.file_storage(id) ON DELETE CASCADE,
    file_type VARCHAR(50) NOT NULL CHECK (file_type IN ('image', 'model', 'thumbnail')),
    display_order INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(hardware_component_id, file_id)
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_hardware_component_files_component ON public.hardware_component_files(hardware_component_id);
CREATE INDEX IF NOT EXISTS idx_hardware_component_files_file ON public.hardware_component_files(file_id);
CREATE INDEX IF NOT EXISTS idx_hardware_component_files_type ON public.hardware_component_files(file_type);

-- Enable RLS
ALTER TABLE public.hardware_component_files ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Public can view hardware component files" ON public.hardware_component_files;
DROP POLICY IF EXISTS "Authenticated users can manage hardware component files" ON public.hardware_component_files;

-- Create RLS policies
CREATE POLICY "Public can view hardware component files" ON public.hardware_component_files
    FOR SELECT TO public
    USING (true);

CREATE POLICY "Authenticated users can manage hardware component files" ON public.hardware_component_files
    FOR ALL TO authenticated
    USING (true);

-- Drop function if exists
DROP FUNCTION IF EXISTS get_hardware_component_files(UUID);

-- Create a function to get hardware component files
CREATE OR REPLACE FUNCTION get_hardware_component_files(component_id UUID)
RETURNS TABLE (
    file_id UUID,
    file_path TEXT,
    file_name TEXT,
    public_url TEXT,
    file_type VARCHAR(50),
    mime_type VARCHAR(255),
    file_size BIGINT,
    display_order INTEGER
) 
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    RETURN QUERY
    SELECT 
        fs.id,
        fs.file_path,
        fs.file_name,
        fs.public_url,
        hcf.file_type,
        fs.mime_type,
        fs.file_size,
        hcf.display_order
    FROM public.file_storage fs
    JOIN public.hardware_component_files hcf ON fs.id = hcf.file_id
    WHERE hcf.hardware_component_id = component_id
    ORDER BY hcf.file_type, hcf.display_order, fs.created_at;
END;
$$;

-- Grant permissions
GRANT ALL ON public.file_storage TO authenticated;
GRANT ALL ON public.hardware_component_files TO authenticated;
GRANT SELECT ON public.file_storage TO anon;
GRANT SELECT ON public.hardware_component_files TO anon;
GRANT EXECUTE ON FUNCTION get_hardware_component_files(UUID) TO public;

-- Insert sample data only if it doesn't exist (using WHERE NOT EXISTS)
INSERT INTO public.file_storage (bucket_name, file_path, file_name, file_size, mime_type, public_url)
SELECT 'hardware-images', 'sample/hinge-1.jpg', 'hinge-1.jpg', 1024000, 'image/jpeg', '/uploads/hardware-images/sample/hinge-1.jpg'
WHERE NOT EXISTS (
    SELECT 1 FROM public.file_storage 
    WHERE bucket_name = 'hardware-images' AND file_path = 'sample/hinge-1.jpg'
);

INSERT INTO public.file_storage (bucket_name, file_path, file_name, file_size, mime_type, public_url)
SELECT 'hardware-models', 'sample/hinge-1.glb', 'hinge-1.glb', 2048000, 'model/gltf-binary', '/uploads/hardware-models/sample/hinge-1.glb'
WHERE NOT EXISTS (
    SELECT 1 FROM public.file_storage 
    WHERE bucket_name = 'hardware-models' AND file_path = 'sample/hinge-1.glb'
);

SELECT 'File storage tables created and configured successfully!' as status;
