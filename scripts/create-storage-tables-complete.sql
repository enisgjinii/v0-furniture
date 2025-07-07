-- First, ensure storage buckets exist
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES 
  ('materials', 'materials', true, 52428800, ARRAY['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif']),
  ('hardware', 'hardware', true, 104857600, ARRAY['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif', 'model/gltf-binary', 'model/gltf+json', 'application/octet-stream']),
  ('patterns', 'patterns', true, 52428800, ARRAY['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif']),
  ('gallery', 'gallery', true, 52428800, ARRAY['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'])
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Drop existing tables if they exist
DROP TABLE IF EXISTS public.file_uploads CASCADE;
DROP TABLE IF EXISTS public.gallery_projects CASCADE;
DROP TABLE IF EXISTS public.patterns CASCADE;
DROP TABLE IF EXISTS public.hardware_components CASCADE;
DROP TABLE IF EXISTS public.materials CASCADE;

-- Create materials table
CREATE TABLE public.materials (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    description TEXT,
    material_category VARCHAR(100),
    color VARCHAR(50),
    finish_type VARCHAR(50),
    thickness DECIMAL(5,2),
    price_per_sqft DECIMAL(10,2),
    image_url TEXT,
    texture_url TEXT,
    supplier VARCHAR(255),
    stock_quantity INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_by UUID REFERENCES auth.users(id)
);

-- Create hardware_components table
CREATE TABLE public.hardware_components (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    description TEXT,
    hardware_category VARCHAR(100),
    brand VARCHAR(100),
    model_number VARCHAR(100),
    price DECIMAL(10,2),
    image_url TEXT,
    model_url TEXT,
    specifications JSONB DEFAULT '{}',
    dimensions JSONB DEFAULT '{}',
    weight DECIMAL(8,3),
    material VARCHAR(100),
    finish VARCHAR(100),
    stock_quantity INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_by UUID REFERENCES auth.users(id)
);

-- Create patterns table
CREATE TABLE public.patterns (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    description TEXT,
    pattern_category VARCHAR(100),
    wood_type VARCHAR(100),
    grain_direction VARCHAR(50),
    image_url TEXT,
    texture_url TEXT,
    seamless BOOLEAN DEFAULT false,
    resolution VARCHAR(20),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_by UUID REFERENCES auth.users(id)
);

-- Create gallery_projects table
CREATE TABLE public.gallery_projects (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(255) NOT NULL,
    description TEXT,
    image_url TEXT,
    thumbnail_url TEXT,
    project_data JSONB DEFAULT '{}',
    tags TEXT[],
    is_featured BOOLEAN DEFAULT false,
    is_public BOOLEAN DEFAULT true,
    views_count INTEGER DEFAULT 0,
    likes_count INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_by UUID REFERENCES auth.users(id)
);

-- Create file_uploads table to track all uploads
CREATE TABLE public.file_uploads (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    bucket_name VARCHAR(100) NOT NULL,
    file_path TEXT NOT NULL,
    file_name VARCHAR(255) NOT NULL,
    file_size BIGINT NOT NULL,
    mime_type VARCHAR(100) NOT NULL,
    public_url TEXT,
    entity_type VARCHAR(50), -- 'material', 'hardware', 'pattern', 'gallery'
    entity_id UUID,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    uploaded_by UUID REFERENCES auth.users(id),
    UNIQUE(bucket_name, file_path)
);

-- Create indexes for better performance
CREATE INDEX idx_materials_name ON public.materials(name);
CREATE INDEX idx_materials_category ON public.materials(material_category);
CREATE INDEX idx_materials_active ON public.materials(is_active);
CREATE INDEX idx_materials_created_by ON public.materials(created_by);

CREATE INDEX idx_hardware_name ON public.hardware_components(name);
CREATE INDEX idx_hardware_category ON public.hardware_components(hardware_category);
CREATE INDEX idx_hardware_active ON public.hardware_components(is_active);
CREATE INDEX idx_hardware_created_by ON public.hardware_components(created_by);

CREATE INDEX idx_patterns_name ON public.patterns(name);
CREATE INDEX idx_patterns_category ON public.patterns(pattern_category);
CREATE INDEX idx_patterns_active ON public.patterns(is_active);
CREATE INDEX idx_patterns_created_by ON public.patterns(created_by);

CREATE INDEX idx_gallery_title ON public.gallery_projects(title);
CREATE INDEX idx_gallery_public ON public.gallery_projects(is_public);
CREATE INDEX idx_gallery_featured ON public.gallery_projects(is_featured);
CREATE INDEX idx_gallery_created_by ON public.gallery_projects(created_by);

CREATE INDEX idx_file_uploads_bucket ON public.file_uploads(bucket_name);
CREATE INDEX idx_file_uploads_entity ON public.file_uploads(entity_type, entity_id);
CREATE INDEX idx_file_uploads_uploaded_by ON public.file_uploads(uploaded_by);

-- Enable RLS on all tables
ALTER TABLE public.materials ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hardware_components ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.patterns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gallery_projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.file_uploads ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for materials
CREATE POLICY "Public can view active materials" ON public.materials
    FOR SELECT TO public
    USING (is_active = true);

CREATE POLICY "Authenticated users can manage materials" ON public.materials
    FOR ALL TO authenticated
    USING (true)
    WITH CHECK (true);

-- Create RLS policies for hardware_components
CREATE POLICY "Public can view active hardware" ON public.hardware_components
    FOR SELECT TO public
    USING (is_active = true);

CREATE POLICY "Authenticated users can manage hardware" ON public.hardware_components
    FOR ALL TO authenticated
    USING (true)
    WITH CHECK (true);

-- Create RLS policies for patterns
CREATE POLICY "Public can view active patterns" ON public.patterns
    FOR SELECT TO public
    USING (is_active = true);

CREATE POLICY "Authenticated users can manage patterns" ON public.patterns
    FOR ALL TO authenticated
    USING (true)
    WITH CHECK (true);

-- Create RLS policies for gallery_projects
CREATE POLICY "Public can view public gallery projects" ON public.gallery_projects
    FOR SELECT TO public
    USING (is_public = true);

CREATE POLICY "Users can manage their gallery projects" ON public.gallery_projects
    FOR ALL TO authenticated
    USING (created_by = auth.uid())
    WITH CHECK (created_by = auth.uid());

-- Create RLS policies for file_uploads
CREATE POLICY "Users can view file uploads" ON public.file_uploads
    FOR SELECT TO authenticated
    USING (true);

CREATE POLICY "Users can manage their file uploads" ON public.file_uploads
    FOR ALL TO authenticated
    USING (uploaded_by = auth.uid())
    WITH CHECK (uploaded_by = auth.uid());

-- Grant permissions
GRANT ALL ON public.materials TO authenticated;
GRANT ALL ON public.hardware_components TO authenticated;
GRANT ALL ON public.patterns TO authenticated;
GRANT ALL ON public.gallery_projects TO authenticated;
GRANT ALL ON public.file_uploads TO authenticated;

GRANT SELECT ON public.materials TO anon;
GRANT SELECT ON public.hardware_components TO anon;
GRANT SELECT ON public.patterns TO anon;
GRANT SELECT ON public.gallery_projects TO anon;

-- Create function for updating timestamps
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create triggers for updated_at
CREATE TRIGGER update_materials_updated_at
    BEFORE UPDATE ON public.materials
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER update_hardware_updated_at
    BEFORE UPDATE ON public.hardware_components
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER update_patterns_updated_at
    BEFORE UPDATE ON public.patterns
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER update_gallery_updated_at
    BEFORE UPDATE ON public.gallery_projects
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_updated_at();

SELECT 'Storage tables and buckets created successfully!' as status;
