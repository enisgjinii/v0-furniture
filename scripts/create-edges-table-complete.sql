-- Create edge_options table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.edge_options (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    name text NOT NULL,
    description text,
    thickness numeric NOT NULL CHECK (thickness > 0),
    material_type text NOT NULL,
    color text NOT NULL,
    finish text NOT NULL,
    price_per_meter numeric NOT NULL CHECK (price_per_meter >= 0),
    active boolean DEFAULT true,
    compatible_materials text[],
    created_by uuid REFERENCES auth.users(id),
    created_at timestamptz DEFAULT now(),
    updated_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.edge_options ENABLE ROW LEVEL SECURITY;

-- Create policies for edge_options
DROP POLICY IF EXISTS "edge_options_select_policy" ON public.edge_options;
DROP POLICY IF EXISTS "edge_options_insert_policy" ON public.edge_options;
DROP POLICY IF EXISTS "edge_options_update_policy" ON public.edge_options;
DROP POLICY IF EXISTS "edge_options_delete_policy" ON public.edge_options;

-- Allow everyone to read edge options
CREATE POLICY "edge_options_select_policy" ON public.edge_options
    FOR SELECT USING (true);

-- Only admins can insert edge options
CREATE POLICY "edge_options_insert_policy" ON public.edge_options
    FOR INSERT WITH CHECK (
        auth.uid() IS NOT NULL AND 
        public.is_admin(auth.uid())
    );

-- Only admins can update edge options
CREATE POLICY "edge_options_update_policy" ON public.edge_options
    FOR UPDATE USING (
        auth.uid() IS NOT NULL AND 
        public.is_admin(auth.uid())
    );

-- Only admins can delete edge options
CREATE POLICY "edge_options_delete_policy" ON public.edge_options
    FOR DELETE USING (
        auth.uid() IS NOT NULL AND 
        public.is_admin(auth.uid())
    );

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_edge_options_material_type ON public.edge_options(material_type);
CREATE INDEX IF NOT EXISTS idx_edge_options_color ON public.edge_options(color);
CREATE INDEX IF NOT EXISTS idx_edge_options_active ON public.edge_options(active);
CREATE INDEX IF NOT EXISTS idx_edge_options_created_by ON public.edge_options(created_by);

-- Create updated_at trigger
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ language 'plpgsql';

DROP TRIGGER IF EXISTS update_edge_options_updated_at ON public.edge_options;
CREATE TRIGGER update_edge_options_updated_at
    BEFORE UPDATE ON public.edge_options
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

-- Add sample data if table is empty
INSERT INTO public.edge_options (name, description, thickness, material_type, color, finish, price_per_meter, active, compatible_materials)
SELECT 
    'PVC White Edge',
    'Standard white PVC edge banding for melamine boards',
    0.4,
    'PVC',
    'White',
    'Matte',
    2.50,
    true,
    ARRAY['Melamine', 'MDF', 'Particleboard']
WHERE NOT EXISTS (SELECT 1 FROM public.edge_options LIMIT 1);

INSERT INTO public.edge_options (name, description, thickness, material_type, color, finish, price_per_meter, active, compatible_materials)
SELECT 
    'Wood Veneer Oak',
    'Natural oak wood veneer edge banding',
    0.6,
    'Wood Veneer',
    'Natural Oak',
    'Satin',
    8.75,
    true,
    ARRAY['Plywood', 'MDF', 'Solid Wood']
WHERE (SELECT COUNT(*) FROM public.edge_options) = 1;

INSERT INTO public.edge_options (name, description, thickness, material_type, color, finish, price_per_meter, active, compatible_materials)
SELECT 
    'ABS Black Edge',
    'Durable black ABS edge banding with smooth finish',
    0.8,
    'ABS',
    'Black',
    'Gloss',
    3.25,
    true,
    ARRAY['MDF', 'Particleboard', 'Plywood']
WHERE (SELECT COUNT(*) FROM public.edge_options) = 2;

SELECT 'Edge options table created successfully with sample data' as status;
