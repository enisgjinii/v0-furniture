-- Create wood_materials table if it doesn't exist
CREATE TABLE IF NOT EXISTS wood_materials (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    material_type VARCHAR(100) NOT NULL DEFAULT 'plywood',
    available_dimensions JSONB NOT NULL DEFAULT '[]',
    edge_options JSONB DEFAULT '[]',
    base_price DECIMAL(10,2) NOT NULL DEFAULT 0,
    price_per_sqm DECIMAL(10,2) NOT NULL DEFAULT 0,
    images JSONB DEFAULT '[]',
    thumbnail_url TEXT,
    wait_time_days INTEGER DEFAULT 5,
    active BOOLEAN DEFAULT true,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_by UUID REFERENCES auth.users(id)
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_wood_materials_active ON wood_materials(active);
CREATE INDEX IF NOT EXISTS idx_wood_materials_material_type ON wood_materials(material_type);
CREATE INDEX IF NOT EXISTS idx_wood_materials_created_by ON wood_materials(created_by);

-- Enable RLS (Row Level Security)
ALTER TABLE wood_materials ENABLE ROW LEVEL SECURITY;

-- Create policies for wood_materials table
DROP POLICY IF EXISTS "Allow read access to wood_materials" ON wood_materials;
CREATE POLICY "Allow read access to wood_materials" ON wood_materials
    FOR SELECT USING (true);

DROP POLICY IF EXISTS "Allow admin insert on wood_materials" ON wood_materials;
CREATE POLICY "Allow admin insert on wood_materials" ON wood_materials
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE profiles.id = auth.uid() 
            AND profiles.role = 'admin'
        )
    );

DROP POLICY IF EXISTS "Allow admin update on wood_materials" ON wood_materials;
CREATE POLICY "Allow admin update on wood_materials" ON wood_materials
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE profiles.id = auth.uid() 
            AND profiles.role = 'admin'
        )
    );

DROP POLICY IF EXISTS "Allow admin delete on wood_materials" ON wood_materials;
CREATE POLICY "Allow admin delete on wood_materials" ON wood_materials
    FOR DELETE USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE profiles.id = auth.uid() 
            AND profiles.role = 'admin'
        )
    );

-- Insert some sample data if table is empty
INSERT INTO wood_materials (name, description, material_type, available_dimensions, base_price, price_per_sqm, wait_time_days, active)
SELECT 
    'Premium Oak Plywood',
    'High-quality oak plywood suitable for furniture making',
    'plywood',
    '[{"width": 1220, "height": 2440, "thickness": 18}, {"width": 1220, "height": 2440, "thickness": 25}]'::jsonb,
    45.00,
    25.50,
    7,
    true
WHERE NOT EXISTS (SELECT 1 FROM wood_materials LIMIT 1);

INSERT INTO wood_materials (name, description, material_type, available_dimensions, base_price, price_per_sqm, wait_time_days, active)
SELECT 
    'Standard MDF',
    'Medium-density fiberboard for general use',
    'mdf',
    '[{"width": 1220, "height": 2440, "thickness": 16}, {"width": 1220, "height": 2440, "thickness": 19}]'::jsonb,
    25.00,
    15.75,
    3,
    true
WHERE (SELECT COUNT(*) FROM wood_materials) < 2;
