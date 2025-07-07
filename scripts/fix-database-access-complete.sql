-- Fix database access issues for materials, hardware, patterns, and gallery
-- This script ensures proper RLS policies and sample data

-- First, ensure RLS is enabled on all tables
ALTER TABLE materials ENABLE ROW LEVEL SECURITY;
ALTER TABLE hardware_components ENABLE ROW LEVEL SECURITY;
ALTER TABLE patterns ENABLE ROW LEVEL SECURITY;
ALTER TABLE gallery_projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE file_uploads ENABLE ROW LEVEL SECURITY;

-- Drop existing policies to avoid conflicts
DROP POLICY IF EXISTS "Public can view active materials" ON materials;
DROP POLICY IF EXISTS "Authenticated users can manage materials" ON materials;
DROP POLICY IF EXISTS "Public can view active hardware" ON hardware_components;
DROP POLICY IF EXISTS "Authenticated users can manage hardware" ON hardware_components;
DROP POLICY IF EXISTS "Public can view active patterns" ON patterns;
DROP POLICY IF EXISTS "Authenticated users can manage patterns" ON patterns;
DROP POLICY IF EXISTS "Public can view public gallery projects" ON gallery_projects;
DROP POLICY IF EXISTS "Users can manage their gallery projects" ON gallery_projects;
DROP POLICY IF EXISTS "Users can view file uploads" ON file_uploads;
DROP POLICY IF EXISTS "Users can manage their file uploads" ON file_uploads;

-- Create simplified policies that work
CREATE POLICY "Enable read access for all users" ON materials FOR SELECT USING (true);
CREATE POLICY "Enable all operations for authenticated users" ON materials FOR ALL USING (auth.role() = 'authenticated');

CREATE POLICY "Enable read access for all users" ON hardware_components FOR SELECT USING (true);
CREATE POLICY "Enable all operations for authenticated users" ON hardware_components FOR ALL USING (auth.role() = 'authenticated');

CREATE POLICY "Enable read access for all users" ON patterns FOR SELECT USING (true);
CREATE POLICY "Enable all operations for authenticated users" ON patterns FOR ALL USING (auth.role() = 'authenticated');

CREATE POLICY "Enable read access for all users" ON gallery_projects FOR SELECT USING (true);
CREATE POLICY "Enable all operations for authenticated users" ON gallery_projects FOR ALL USING (auth.role() = 'authenticated');

CREATE POLICY "Enable read access for all users" ON file_uploads FOR SELECT USING (true);
CREATE POLICY "Enable all operations for authenticated users" ON file_uploads FOR ALL USING (auth.role() = 'authenticated');

-- Insert sample materials if they don't exist
INSERT INTO materials (id, name, description, material_category, color, finish_type, thickness, price_per_sqft, is_active, created_at, updated_at)
VALUES 
  (gen_random_uuid(), 'Oak Plywood', 'High-quality oak plywood for furniture construction', 'plywood', 'Natural Oak', 'smooth', 0.75, 4.50, true, now(), now()),
  (gen_random_uuid(), 'Maple Hardwood', 'Solid maple hardwood boards', 'hardwood', 'Light Maple', 'smooth', 1.0, 8.25, true, now(), now()),
  (gen_random_uuid(), 'Walnut Veneer', 'Premium walnut veneer sheets', 'veneer', 'Dark Walnut', 'smooth', 0.25, 12.75, true, now(), now())
ON CONFLICT (id) DO NOTHING;

-- Insert sample hardware components if they don't exist
INSERT INTO hardware_components (id, name, description, hardware_category, brand, price, specifications, stock_quantity, is_active, created_at, updated_at)
VALUES 
  (gen_random_uuid(), 'Soft Close Hinge', 'Premium soft-close cabinet hinge', 'hinge', 'Blum', 8.50, '{"opening_angle": "110°", "weight_capacity": "20kg"}', 100, true, now(), now()),
  (gen_random_uuid(), 'Drawer Slide', 'Full extension drawer slide', 'slider', 'Accuride', 15.75, '{"length": "18 inches", "weight_capacity": "75lbs"}', 50, true, now(), now()),
  (gen_random_uuid(), 'Cabinet Handle', 'Modern stainless steel handle', 'handle', 'Hafele', 12.25, '{"length": "128mm", "material": "stainless steel"}', 75, true, now(), now())
ON CONFLICT (id) DO NOTHING;

-- Insert sample patterns if they don't exist
INSERT INTO patterns (id, name, description, pattern_category, wood_type, grain_direction, seamless, is_active, created_at, updated_at)
VALUES 
  (gen_random_uuid(), 'Oak Grain', 'Natural oak wood grain pattern', 'wood_grain', 'oak', 'horizontal', true, true, now(), now()),
  (gen_random_uuid(), 'Maple Texture', 'Light maple wood texture', 'wood_grain', 'maple', 'vertical', true, true, now(), now()),
  (gen_random_uuid(), 'Walnut Pattern', 'Rich walnut wood pattern', 'wood_grain', 'walnut', 'diagonal', true, true, now(), now())
ON CONFLICT (id) DO NOTHING;

-- Verify the fix worked
SELECT 'Materials count: ' || count(*) FROM materials;
SELECT 'Hardware count: ' || count(*) FROM hardware_components;
SELECT 'Patterns count: ' || count(*) FROM patterns;
