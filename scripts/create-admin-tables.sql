-- Create all required tables for admin functionality

-- 1. Hardware Components Table
CREATE TABLE IF NOT EXISTS hardware_components (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    type VARCHAR(50) NOT NULL,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    specifications JSONB DEFAULT '{}',
    price DECIMAL(10,2) NOT NULL DEFAULT 0,
    model_url TEXT,
    images JSONB DEFAULT '[]',
    thumbnail_url TEXT,
    inventory_count INTEGER DEFAULT 0,
    wait_time_days INTEGER DEFAULT 5,
    active BOOLEAN DEFAULT true,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_by UUID REFERENCES auth.users(id)
);

-- 2. Wood Materials Table
CREATE TABLE IF NOT EXISTS wood_materials (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    material_type VARCHAR(100) NOT NULL,
    available_dimensions JSONB DEFAULT '[]',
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

-- 3. Edge Options Table
CREATE TABLE IF NOT EXISTS edge_options (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    price_per_meter DECIMAL(10,2) NOT NULL DEFAULT 0,
    compatible_materials JSONB DEFAULT '[]',
    images JSONB DEFAULT '[]',
    thumbnail_url TEXT,
    active BOOLEAN DEFAULT true,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_by UUID REFERENCES auth.users(id)
);

-- 4. Patterns Table (if not exists)
CREATE TABLE IF NOT EXISTS patterns (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    category VARCHAR(100) DEFAULT 'solid',
    color_hex VARCHAR(7) DEFAULT '#FFFFFF',
    is_premium BOOLEAN DEFAULT false,
    price_factor DECIMAL(3,1) DEFAULT 1.0,
    thumbnail_url TEXT,
    texture_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_hardware_components_type ON hardware_components(type);
CREATE INDEX IF NOT EXISTS idx_hardware_components_active ON hardware_components(active);
CREATE INDEX IF NOT EXISTS idx_wood_materials_type ON wood_materials(material_type);
CREATE INDEX IF NOT EXISTS idx_wood_materials_active ON wood_materials(active);
CREATE INDEX IF NOT EXISTS idx_edge_options_active ON edge_options(active);
CREATE INDEX IF NOT EXISTS idx_patterns_category ON patterns(category);

-- Enable RLS
ALTER TABLE hardware_components ENABLE ROW LEVEL SECURITY;
ALTER TABLE wood_materials ENABLE ROW LEVEL SECURITY;
ALTER TABLE edge_options ENABLE ROW LEVEL SECURITY;
ALTER TABLE patterns ENABLE ROW LEVEL SECURITY;

-- Create policies for hardware_components
DROP POLICY IF EXISTS "Allow read access to hardware_components" ON hardware_components;
CREATE POLICY "Allow read access to hardware_components" ON hardware_components
    FOR SELECT USING (true);

DROP POLICY IF EXISTS "Allow admin insert on hardware_components" ON hardware_components;
CREATE POLICY "Allow admin insert on hardware_components" ON hardware_components
    FOR INSERT WITH CHECK (
        auth.email() LIKE '%@setles.si' OR
        EXISTS (
            SELECT 1 FROM user_roles ur 
            WHERE ur.user_id = auth.uid() 
            AND ur.role_name = 'admin'
        )
    );

DROP POLICY IF EXISTS "Allow admin update on hardware_components" ON hardware_components;
CREATE POLICY "Allow admin update on hardware_components" ON hardware_components
    FOR UPDATE USING (
        auth.email() LIKE '%@setles.si' OR
        EXISTS (
            SELECT 1 FROM user_roles ur 
            WHERE ur.user_id = auth.uid() 
            AND ur.role_name = 'admin'
        )
    );

-- Create policies for wood_materials
DROP POLICY IF EXISTS "Allow read access to wood_materials" ON wood_materials;
CREATE POLICY "Allow read access to wood_materials" ON wood_materials
    FOR SELECT USING (true);

DROP POLICY IF EXISTS "Allow admin insert on wood_materials" ON wood_materials;
CREATE POLICY "Allow admin insert on wood_materials" ON wood_materials
    FOR INSERT WITH CHECK (
        auth.email() LIKE '%@setles.si' OR
        EXISTS (
            SELECT 1 FROM user_roles ur 
            WHERE ur.user_id = auth.uid() 
            AND ur.role_name = 'admin'
        )
    );

DROP POLICY IF EXISTS "Allow admin update on wood_materials" ON wood_materials;
CREATE POLICY "Allow admin update on wood_materials" ON wood_materials
    FOR UPDATE USING (
        auth.email() LIKE '%@setles.si' OR
        EXISTS (
            SELECT 1 FROM user_roles ur 
            WHERE ur.user_id = auth.uid() 
            AND ur.role_name = 'admin'
        )
    );

-- Create policies for edge_options
DROP POLICY IF EXISTS "Allow read access to edge_options" ON edge_options;
CREATE POLICY "Allow read access to edge_options" ON edge_options
    FOR SELECT USING (true);

DROP POLICY IF EXISTS "Allow admin insert on edge_options" ON edge_options;
CREATE POLICY "Allow admin insert on edge_options" ON edge_options
    FOR INSERT WITH CHECK (
        auth.email() LIKE '%@setles.si' OR
        EXISTS (
            SELECT 1 FROM user_roles ur 
            WHERE ur.user_id = auth.uid() 
            AND ur.role_name = 'admin'
        )
    );

DROP POLICY IF EXISTS "Allow admin update on edge_options" ON edge_options;
CREATE POLICY "Allow admin update on edge_options" ON edge_options
    FOR UPDATE USING (
        auth.email() LIKE '%@setles.si' OR
        EXISTS (
            SELECT 1 FROM user_roles ur 
            WHERE ur.user_id = auth.uid() 
            AND ur.role_name = 'admin'
        )
    );

-- Create policies for patterns
DROP POLICY IF EXISTS "Allow read access to patterns" ON patterns;
CREATE POLICY "Allow read access to patterns" ON patterns
    FOR SELECT USING (true);

DROP POLICY IF EXISTS "Allow admin insert on patterns" ON patterns;
CREATE POLICY "Allow admin insert on patterns" ON patterns
    FOR INSERT WITH CHECK (
        auth.email() LIKE '%@setles.si' OR
        EXISTS (
            SELECT 1 FROM user_roles ur 
            WHERE ur.user_id = auth.uid() 
            AND ur.role_name = 'admin'
        )
    );

DROP POLICY IF EXISTS "Allow admin update on patterns" ON patterns;
CREATE POLICY "Allow admin update on patterns" ON patterns
    FOR UPDATE USING (
        auth.email() LIKE '%@setles.si' OR
        EXISTS (
            SELECT 1 FROM user_roles ur 
            WHERE ur.user_id = auth.uid() 
            AND ur.role_name = 'admin'
        )
    );

-- Grant necessary permissions
GRANT ALL ON hardware_components TO authenticated;
GRANT ALL ON wood_materials TO authenticated;
GRANT ALL ON edge_options TO authenticated;
GRANT ALL ON patterns TO authenticated;

-- Insert some test data to verify tables work
INSERT INTO patterns (name, category, color_hex, is_premium, price_factor) 
VALUES 
    ('Test Oak', 'wood', '#D4BE9C', false, 1.0),
    ('Test White', 'solid', '#FFFFFF', false, 1.0)
ON CONFLICT DO NOTHING;

SELECT 'Tables created successfully' as status;
