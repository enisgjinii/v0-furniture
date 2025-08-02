-- Drop existing tables and functions to start fresh
DROP TABLE IF EXISTS edge_options CASCADE;
DROP TABLE IF EXISTS user_roles CASCADE;
DROP FUNCTION IF EXISTS is_admin(uuid);
DROP FUNCTION IF EXISTS get_user_role(uuid);

-- Create user_roles table with correct structure
CREATE TABLE IF NOT EXISTS user_roles (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    role TEXT NOT NULL CHECK (role IN ('admin', 'operator', 'user')),
    assigned_by UUID REFERENCES auth.users(id),
    assigned_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id, role)
);

-- Create edge_options table that references patterns table
CREATE TABLE IF NOT EXISTS edge_options (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    material_id TEXT, -- This will reference patterns.material_id
    thickness DECIMAL(5,2) NOT NULL DEFAULT 0.4,
    material_type TEXT NOT NULL,
    color TEXT NOT NULL,
    finish TEXT NOT NULL,
    price_per_meter DECIMAL(10,2) NOT NULL DEFAULT 0,
    active BOOLEAN DEFAULT true,
    compatible_materials TEXT[] DEFAULT '{}',
    created_by UUID REFERENCES auth.users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS on both tables
ALTER TABLE user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE edge_options ENABLE ROW LEVEL SECURITY;

-- Create functions for role checking
CREATE OR REPLACE FUNCTION is_admin(check_user_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 
        FROM user_roles 
        WHERE user_id = check_user_id 
        AND role = 'admin'
    );
END;
$$;

CREATE OR REPLACE FUNCTION get_user_role(check_user_id UUID)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    user_role TEXT;
BEGIN
    SELECT role INTO user_role
    FROM user_roles 
    WHERE user_id = check_user_id 
    ORDER BY 
        CASE role 
            WHEN 'admin' THEN 1 
            WHEN 'operator' THEN 2 
            WHEN 'user' THEN 3 
        END
    LIMIT 1;
    
    RETURN COALESCE(user_role, 'user');
END;
$$;

-- RLS Policies for user_roles
CREATE POLICY "Users can view their own roles" ON user_roles
    FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Admins can view all roles" ON user_roles
    FOR SELECT USING (is_admin(auth.uid()));

CREATE POLICY "Admins can insert roles" ON user_roles
    FOR INSERT WITH CHECK (is_admin(auth.uid()));

CREATE POLICY "Admins can update roles" ON user_roles
    FOR UPDATE USING (is_admin(auth.uid()));

CREATE POLICY "Admins can delete roles" ON user_roles
    FOR DELETE USING (is_admin(auth.uid()));

-- RLS Policies for edge_options
CREATE POLICY "Anyone can view active edge options" ON edge_options
    FOR SELECT USING (active = true OR is_admin(auth.uid()));

CREATE POLICY "Admins can view all edge options" ON edge_options
    FOR SELECT USING (is_admin(auth.uid()));

CREATE POLICY "Admins can insert edge options" ON edge_options
    FOR INSERT WITH CHECK (is_admin(auth.uid()));

CREATE POLICY "Admins can update edge options" ON edge_options
    FOR UPDATE USING (is_admin(auth.uid()));

CREATE POLICY "Admins can delete edge options" ON edge_options
    FOR DELETE USING (is_admin(auth.uid()));

-- Assign admin role to current user (if authenticated)
DO $$
DECLARE
    current_user_id UUID;
BEGIN
    -- Get the current authenticated user ID
    SELECT auth.uid() INTO current_user_id;
    
    -- Only proceed if there's an authenticated user
    IF current_user_id IS NOT NULL THEN
        -- Insert admin role for current user (ignore if already exists)
        INSERT INTO user_roles (user_id, role, assigned_by)
        VALUES (current_user_id, 'admin', current_user_id)
        ON CONFLICT (user_id, role) DO NOTHING;
        
        RAISE NOTICE 'Admin role assigned to user: %', current_user_id;
    ELSE
        RAISE NOTICE 'No authenticated user found. Please log in and run this script again.';
    END IF;
END;
$$;

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_user_roles_user_id ON user_roles(user_id);
CREATE INDEX IF NOT EXISTS idx_user_roles_role ON user_roles(role);
CREATE INDEX IF NOT EXISTS idx_edge_options_active ON edge_options(active);
CREATE INDEX IF NOT EXISTS idx_edge_options_material_id ON edge_options(material_id);
CREATE INDEX IF NOT EXISTS idx_edge_options_material_type ON edge_options(material_type);

-- Insert sample edge options that reference existing patterns
INSERT INTO edge_options (name, description, material_id, thickness, material_type, color, finish, price_per_meter, active, compatible_materials) VALUES
('PVC White Edge', 'High-quality PVC edge banding in white', 'MAT_WHITE_001', 0.4, 'PVC', 'White', 'Matte', 2.50, true, ARRAY['MDF', 'Particleboard', 'Plywood']),
('PVC Black Edge', 'Durable PVC edge banding in black', 'MAT_BLACK_001', 0.4, 'PVC', 'Black', 'Matte', 2.50, true, ARRAY['MDF', 'Particleboard', 'Plywood']),
('Wood Veneer Oak Edge', 'Natural oak wood veneer edge banding', 'MAT_OAK_001', 0.6, 'Wood Veneer', 'Natural Oak', 'Satin', 8.50, true, ARRAY['Plywood', 'Solid Wood', 'MDF']),
('Melamine White Edge', 'Melamine edge banding in white', 'MAT_WHITE_MEL_001', 0.4, 'Melamine', 'White', 'Matte', 1.80, true, ARRAY['Melamine', 'Particleboard']),
('ABS Gray Edge', 'ABS plastic edge banding in gray', 'MAT_GRAY_001', 1.0, 'ABS', 'Gray', 'Textured', 3.20, true, ARRAY['MDF', 'Particleboard', 'Plywood'])
ON CONFLICT DO NOTHING;

-- Verify the setup
SELECT 'Setup completed successfully!' as status;
SELECT 'User roles table:' as info, COUNT(*) as count FROM user_roles;
SELECT 'Edge options table:' as info, COUNT(*) as count FROM edge_options;
