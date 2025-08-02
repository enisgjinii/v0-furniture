-- Add material_id column to patterns table for connecting with edge options
-- This script should be run in Supabase SQL Editor

-- First, check if the column already exists
DO $$
BEGIN
    -- Add material_id column to patterns table if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'patterns' 
        AND column_name = 'material_id'
    ) THEN
        ALTER TABLE patterns ADD COLUMN material_id TEXT;
        
        -- Add index for better performance
        CREATE INDEX IF NOT EXISTS idx_patterns_material_id ON patterns(material_id);
        
        -- Add comment
        COMMENT ON COLUMN patterns.material_id IS 'Unique identifier for connecting materials with edge options';
        
        RAISE NOTICE 'Added material_id column to patterns table';
    ELSE
        RAISE NOTICE 'material_id column already exists in patterns table';
    END IF;
END $$;

-- Update edge_options table structure
DO $$
BEGIN
    -- Add material_id column to edge_options table if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'edge_options' 
        AND column_name = 'material_id'
    ) THEN
        ALTER TABLE edge_options ADD COLUMN material_id TEXT;
        
        -- Add index for better performance
        CREATE INDEX IF NOT EXISTS idx_edge_options_material_id ON edge_options(material_id);
        
        -- Add comment
        COMMENT ON COLUMN edge_options.material_id IS 'References patterns.material_id for material-edge connections';
        
        RAISE NOTICE 'Added material_id column to edge_options table';
    ELSE
        RAISE NOTICE 'material_id column already exists in edge_options table';
    END IF;

    -- Add material column to edge_options table if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'edge_options' 
        AND column_name = 'material'
    ) THEN
        ALTER TABLE edge_options ADD COLUMN material TEXT;
        
        -- Add comment
        COMMENT ON COLUMN edge_options.material IS 'Edge material type (ABS, PVC, Wood Veneer, etc.)';
        
        RAISE NOTICE 'Added material column to edge_options table';
    ELSE
        RAISE NOTICE 'material column already exists in edge_options table';
    END IF;

    -- Add thickness column to edge_options table if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'edge_options' 
        AND column_name = 'thickness'
    ) THEN
        ALTER TABLE edge_options ADD COLUMN thickness DECIMAL(5,2);
        
        -- Add comment
        COMMENT ON COLUMN edge_options.thickness IS 'Edge thickness in millimeters';
        
        RAISE NOTICE 'Added thickness column to edge_options table';
    ELSE
        RAISE NOTICE 'thickness column already exists in edge_options table';
    END IF;

    -- Add image_url column to edge_options table if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'edge_options' 
        AND column_name = 'image_url'
    ) THEN
        ALTER TABLE edge_options ADD COLUMN image_url TEXT;
        
        -- Add comment
        COMMENT ON COLUMN edge_options.image_url IS 'URL to edge option image';
        
        RAISE NOTICE 'Added image_url column to edge_options table';
    ELSE
        RAISE NOTICE 'image_url column already exists in edge_options table';
    END IF;
END $$;

-- Insert the Stone Beige material example
INSERT INTO patterns (
    material_id,
    name,
    description,
    material_type,
    base_price,
    price_per_sqm,
    available_dimensions,
    wait_time_days,
    active,
    created_at,
    updated_at
) VALUES (
    'K680',
    'Stone Beige',
    'Pearl Sand texture melamine faced board',
    'melamine',
    50.00,
    70.00,
    '[{"width": 2800, "height": 2070, "thickness": 18}]'::jsonb,
    5,
    true,
    NOW(),
    NOW()
) ON CONFLICT (material_id) DO UPDATE SET
    name = EXCLUDED.name,
    description = EXCLUDED.description,
    material_type = EXCLUDED.material_type,
    base_price = EXCLUDED.base_price,
    price_per_sqm = EXCLUDED.price_per_sqm,
    available_dimensions = EXCLUDED.available_dimensions,
    wait_time_days = EXCLUDED.wait_time_days,
    updated_at = NOW();

-- Insert the 722T edge option example
INSERT INTO edge_options (
    material_id,
    name,
    description,
    material,
    thickness,
    price_per_meter,
    active,
    created_at,
    updated_at
) VALUES (
    'K680',
    '722T',
    'ABS edge banding for Stone Beige material',
    'ABS',
    1.0,
    2.50,
    true,
    NOW(),
    NOW()
) ON CONFLICT (name, material_id) DO UPDATE SET
    description = EXCLUDED.description,
    material = EXCLUDED.material,
    thickness = EXCLUDED.thickness,
    price_per_meter = EXCLUDED.price_per_meter,
    updated_at = NOW();

-- Verify the data was inserted
SELECT 
    p.material_id,
    p.name as material_name,
    p.material_type,
    p.base_price,
    p.price_per_sqm,
    e.name as edge_name,
    e.material as edge_material,
    e.thickness as edge_thickness,
    e.price_per_meter
FROM patterns p
LEFT JOIN edge_options e ON p.material_id = e.material_id
WHERE p.material_id = 'K680';

RAISE NOTICE 'Material and edge option setup completed successfully!';
