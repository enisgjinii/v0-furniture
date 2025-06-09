-- Ensure wood_materials table exists with all necessary columns
-- This script will create the table if it doesn't exist and add missing columns

-- Create wood_materials table if it doesn't exist
CREATE TABLE IF NOT EXISTS wood_materials (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    material_type VARCHAR(100) DEFAULT 'hardwood',
    base_price DECIMAL(10,2) DEFAULT 0.00,
    price_per_sqm DECIMAL(10,2) DEFAULT 0.00,
    thumbnail_url TEXT,
    images JSONB DEFAULT '[]'::jsonb,
    available_dimensions JSONB DEFAULT '[{"width": 2440, "height": 1220, "thickness": 18}]'::jsonb,
    wait_time_days INTEGER DEFAULT 5,
    active BOOLEAN DEFAULT true,
    stock_quantity INTEGER DEFAULT 0,
    min_stock_level INTEGER DEFAULT 10,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Add missing columns if they don't exist
DO $$ 
BEGIN
    -- Add description column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'wood_materials' AND column_name = 'description') THEN
        ALTER TABLE wood_materials ADD COLUMN description TEXT;
    END IF;

    -- Add material_type column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'wood_materials' AND column_name = 'material_type') THEN
        ALTER TABLE wood_materials ADD COLUMN material_type VARCHAR(100) DEFAULT 'hardwood';
    END IF;

    -- Add base_price column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'wood_materials' AND column_name = 'base_price') THEN
        ALTER TABLE wood_materials ADD COLUMN base_price DECIMAL(10,2) DEFAULT 0.00;
    END IF;

    -- Add price_per_sqm column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'wood_materials' AND column_name = 'price_per_sqm') THEN
        ALTER TABLE wood_materials ADD COLUMN price_per_sqm DECIMAL(10,2) DEFAULT 0.00;
    END IF;

    -- Add thumbnail_url column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'wood_materials' AND column_name = 'thumbnail_url') THEN
        ALTER TABLE wood_materials ADD COLUMN thumbnail_url TEXT;
    END IF;

    -- Add images column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'wood_materials' AND column_name = 'images') THEN
        ALTER TABLE wood_materials ADD COLUMN images JSONB DEFAULT '[]'::jsonb;
    END IF;

    -- Add available_dimensions column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'wood_materials' AND column_name = 'available_dimensions') THEN
        ALTER TABLE wood_materials ADD COLUMN available_dimensions JSONB DEFAULT '[{"width": 2440, "height": 1220, "thickness": 18}]'::jsonb;
    END IF;

    -- Add wait_time_days column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'wood_materials' AND column_name = 'wait_time_days') THEN
        ALTER TABLE wood_materials ADD COLUMN wait_time_days INTEGER DEFAULT 5;
    END IF;

    -- Add active column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'wood_materials' AND column_name = 'active') THEN
        ALTER TABLE wood_materials ADD COLUMN active BOOLEAN DEFAULT true;
    END IF;

    -- Add stock_quantity column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'wood_materials' AND column_name = 'stock_quantity') THEN
        ALTER TABLE wood_materials ADD COLUMN stock_quantity INTEGER DEFAULT 0;
    END IF;

    -- Add min_stock_level column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'wood_materials' AND column_name = 'min_stock_level') THEN
        ALTER TABLE wood_materials ADD COLUMN min_stock_level INTEGER DEFAULT 10;
    END IF;

    -- Add created_at column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'wood_materials' AND column_name = 'created_at') THEN
        ALTER TABLE wood_materials ADD COLUMN created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
    END IF;

    -- Add updated_at column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'wood_materials' AND column_name = 'updated_at') THEN
        ALTER TABLE wood_materials ADD COLUMN updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
    END IF;
END $$;

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_wood_materials_active ON wood_materials(active);
CREATE INDEX IF NOT EXISTS idx_wood_materials_material_type ON wood_materials(material_type);
CREATE INDEX IF NOT EXISTS idx_wood_materials_name ON wood_materials(name);

-- Enable RLS (Row Level Security)
ALTER TABLE wood_materials ENABLE ROW LEVEL SECURITY;

-- Create policies for wood_materials table
DROP POLICY IF EXISTS "Allow read access to wood_materials" ON wood_materials;
CREATE POLICY "Allow read access to wood_materials" ON wood_materials
    FOR SELECT USING (true);

DROP POLICY IF EXISTS "Allow admin full access to wood_materials" ON wood_materials;
CREATE POLICY "Allow admin full access to wood_materials" ON wood_materials
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM user_roles ur 
            JOIN role_assignments ra ON ur.id = ra.role_id 
            WHERE ra.user_id = auth.uid() 
            AND ur.role_name = 'admin'
        )
    );

-- Insert some sample data if the table is empty
INSERT INTO wood_materials (name, description, material_type, base_price, price_per_sqm, wait_time_days, active)
SELECT 
    'Oak Veneer', 
    'High-quality oak veneer with natural grain pattern', 
    'veneer', 
    25.00, 
    45.00, 
    7, 
    true
WHERE NOT EXISTS (SELECT 1 FROM wood_materials WHERE name = 'Oak Veneer');

INSERT INTO wood_materials (name, description, material_type, base_price, price_per_sqm, wait_time_days, active)
SELECT 
    'Birch Plywood', 
    'Premium birch plywood, perfect for furniture construction', 
    'plywood', 
    30.00, 
    55.00, 
    5, 
    true
WHERE NOT EXISTS (SELECT 1 FROM wood_materials WHERE name = 'Birch Plywood');

INSERT INTO wood_materials (name, description, material_type, base_price, price_per_sqm, wait_time_days, active)
SELECT 
    'MDF Board', 
    'Medium-density fiberboard for painted finishes', 
    'mdf', 
    15.00, 
    25.00, 
    3, 
    true
WHERE NOT EXISTS (SELECT 1 FROM wood_materials WHERE name = 'MDF Board');

INSERT INTO wood_materials (name, description, material_type, base_price, price_per_sqm, wait_time_days, active)
SELECT 
    'Walnut Solid Wood', 
    'Premium walnut solid wood for high-end furniture', 
    'solid_wood', 
    80.00, 
    120.00, 
    14, 
    true
WHERE NOT EXISTS (SELECT 1 FROM wood_materials WHERE name = 'Walnut Solid Wood');

-- Update timestamps for existing records
UPDATE wood_materials 
SET updated_at = NOW() 
WHERE updated_at IS NULL;

COMMIT;

-- Display summary
SELECT 
    'wood_materials table setup complete' as status,
    COUNT(*) as total_materials,
    COUNT(*) FILTER (WHERE active = true) as active_materials
FROM wood_materials;
