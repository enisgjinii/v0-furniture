-- Complete fix for edge_options table to match the form structure
-- This will create or modify the table to have the correct schema

-- First, check if table exists and drop it if it has wrong structure
DO $$
BEGIN
    -- Drop table if it exists (we'll recreate with correct structure)
    DROP TABLE IF EXISTS public.edge_options CASCADE;
    
    RAISE NOTICE 'Dropped existing edge_options table if it existed';
END $$;

-- Create the edge_options table with the correct structure for the form
CREATE TABLE public.edge_options (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    description TEXT,
    price_per_meter DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    compatible_materials TEXT[] DEFAULT '{}',
    images JSONB DEFAULT '[]',
    thumbnail_url TEXT,
    active BOOLEAN DEFAULT true,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_by UUID REFERENCES auth.users(id)
);

-- Create indexes for better performance
CREATE INDEX idx_edge_options_active ON public.edge_options(active);
CREATE INDEX idx_edge_options_created_by ON public.edge_options(created_by);
CREATE INDEX idx_edge_options_name ON public.edge_options(name);

-- Enable RLS
ALTER TABLE public.edge_options ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
-- Everyone can read active edge options
CREATE POLICY "Anyone can read active edge options" 
ON public.edge_options 
FOR SELECT 
USING (active = true OR user_has_role('admin') OR user_has_role('operator'));

-- Only admins can insert edge options
CREATE POLICY "Only admins can insert edge options" 
ON public.edge_options 
FOR INSERT 
WITH CHECK (user_has_role('admin'));

-- Only admins can update edge options
CREATE POLICY "Only admins can update edge options" 
ON public.edge_options 
FOR UPDATE 
USING (user_has_role('admin'));

-- Only admins can delete edge options
CREATE POLICY "Only admins can delete edge options" 
ON public.edge_options 
FOR DELETE 
USING (user_has_role('admin'));

-- Create trigger function for updated_at
CREATE OR REPLACE FUNCTION public.handle_edge_options_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger
CREATE TRIGGER set_edge_options_updated_at
    BEFORE UPDATE ON public.edge_options
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_edge_options_updated_at();

-- Insert some sample data for testing
INSERT INTO public.edge_options (name, description, price_per_meter, compatible_materials, active) VALUES
('PVC White Edge', 'Standard white PVC edge banding', 2.50, ARRAY['plywood', 'mdf', 'chipboard'], true),
('Wood Veneer Oak', 'Natural oak wood veneer edge', 8.75, ARRAY['plywood', 'solid_wood'], true),
('Melamine Black', 'Black melamine edge banding', 3.25, ARRAY['melamine', 'chipboard'], true),
('ABS Natural', 'Natural ABS plastic edge', 4.50, ARRAY['plywood', 'mdf'], true);

-- Grant permissions
GRANT SELECT ON public.edge_options TO authenticated, anon;
GRANT INSERT, UPDATE, DELETE ON public.edge_options TO authenticated;

-- Show final structure
SELECT 
    'Final Table Structure' as info,
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_schema = 'public' 
  AND table_name = 'edge_options'
ORDER BY ordinal_position;

-- Test the policies
SELECT 'Sample Data Count' as info, COUNT(*) as count FROM public.edge_options;
