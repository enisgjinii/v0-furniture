-- Create tables for 3D hardware model management
-- This extends the existing hardware_components table with 3D model support

-- Add 3D model fields to hardware_components if they don't exist
ALTER TABLE hardware_components 
ADD COLUMN IF NOT EXISTS model_3d_url TEXT,
ADD COLUMN IF NOT EXISTS model_file_size INTEGER,
ADD COLUMN IF NOT EXISTS model_format VARCHAR(10),
ADD COLUMN IF NOT EXISTS bounding_box JSONB,
ADD COLUMN IF NOT EXISTS default_scale DECIMAL(5,3) DEFAULT 1.0;

-- Create hardware_placements table for tracking hardware on furniture
CREATE TABLE IF NOT EXISTS hardware_placements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    furniture_id UUID NOT NULL,
    hardware_component_id UUID NOT NULL REFERENCES hardware_components(id) ON DELETE CASCADE,
    position_x DECIMAL(10,6) NOT NULL DEFAULT 0,
    position_y DECIMAL(10,6) NOT NULL DEFAULT 0,
    position_z DECIMAL(10,6) NOT NULL DEFAULT 0,
    rotation_x DECIMAL(10,6) NOT NULL DEFAULT 0,
    rotation_y DECIMAL(10,6) NOT NULL DEFAULT 0,
    rotation_z DECIMAL(10,6) NOT NULL DEFAULT 0,
    scale_factor DECIMAL(5,3) NOT NULL DEFAULT 1.0,
    attached_to VARCHAR(50) NOT NULL DEFAULT 'body', -- 'door', 'drawer', 'side', 'top', 'bottom', 'back'
    attachment_point VARCHAR(100), -- specific attachment description
    quantity INTEGER NOT NULL DEFAULT 1,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_by UUID REFERENCES auth.users(id)
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_hardware_placements_furniture_id ON hardware_placements(furniture_id);
CREATE INDEX IF NOT EXISTS idx_hardware_placements_hardware_id ON hardware_placements(hardware_component_id);
CREATE INDEX IF NOT EXISTS idx_hardware_placements_attached_to ON hardware_placements(attached_to);

-- Create RLS policies for hardware_placements
ALTER TABLE hardware_placements ENABLE ROW LEVEL SECURITY;

-- Users can view all hardware placements
CREATE POLICY "Users can view hardware placements" ON hardware_placements
    FOR SELECT USING (true);

-- Users can insert their own hardware placements
CREATE POLICY "Users can insert hardware placements" ON hardware_placements
    FOR INSERT WITH CHECK (auth.uid() = created_by);

-- Users can update their own hardware placements
CREATE POLICY "Users can update own hardware placements" ON hardware_placements
    FOR UPDATE USING (auth.uid() = created_by);

-- Users can delete their own hardware placements
CREATE POLICY "Users can delete own hardware placements" ON hardware_placements
    FOR DELETE USING (auth.uid() = created_by);

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_hardware_placements_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for updated_at
CREATE TRIGGER update_hardware_placements_updated_at
    BEFORE UPDATE ON hardware_placements
    FOR EACH ROW
    EXECUTE FUNCTION update_hardware_placements_updated_at();

-- Add some sample 3D model data to existing hardware components
UPDATE hardware_components 
SET 
    model_format = 'glb',
    default_scale = 1.0,
    bounding_box = '{"width": 0.035, "height": 0.026, "depth": 0.014}'::jsonb
WHERE name LIKE '%Hinge%';

UPDATE hardware_components 
SET 
    model_format = 'glb',
    default_scale = 1.0,
    bounding_box = '{"width": 0.128, "height": 0.012, "depth": 0.025}'::jsonb
WHERE name LIKE '%Handle%';

UPDATE hardware_components 
SET 
    model_format = 'glb',
    default_scale = 1.0,
    bounding_box = '{"width": 0.500, "height": 0.045, "depth": 0.012}'::jsonb
WHERE name LIKE '%Slide%';
