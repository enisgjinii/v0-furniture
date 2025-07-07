-- Run this script in your Supabase SQL editor to fix database access issues

-- Complete fix for database access issues
-- This script fixes RLS policies and ensures proper access

-- Step 1: Temporarily disable RLS to fix issues
ALTER TABLE materials DISABLE ROW LEVEL SECURITY;
ALTER TABLE hardware_components DISABLE ROW LEVEL SECURITY;
ALTER TABLE patterns DISABLE ROW LEVEL SECURITY;
ALTER TABLE gallery_projects DISABLE ROW LEVEL SECURITY;
ALTER TABLE file_uploads DISABLE ROW LEVEL SECURITY;

-- Step 2: Drop all existing policies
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

-- Step 3: Create simple, working policies

-- Materials policies
ALTER TABLE materials ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow all read access to materials" ON materials
  FOR SELECT USING (true);
CREATE POLICY "Allow authenticated users to manage materials" ON materials
  FOR ALL USING (auth.role() = 'authenticated');

-- Hardware policies  
ALTER TABLE hardware_components ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow all read access to hardware" ON hardware_components
  FOR SELECT USING (true);
CREATE POLICY "Allow authenticated users to manage hardware" ON hardware_components
  FOR ALL USING (auth.role() = 'authenticated');

-- Patterns policies
ALTER TABLE patterns ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow all read access to patterns" ON patterns
  FOR SELECT USING (true);
CREATE POLICY "Allow authenticated users to manage patterns" ON patterns
  FOR ALL USING (auth.role() = 'authenticated');

-- Gallery policies
ALTER TABLE gallery_projects ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow public read access to public gallery" ON gallery_projects
  FOR SELECT USING (is_public = true OR auth.role() = 'authenticated');
CREATE POLICY "Allow authenticated users to manage gallery" ON gallery_projects
  FOR ALL USING (auth.role() = 'authenticated');

-- File uploads policies
ALTER TABLE file_uploads ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow all read access to file uploads" ON file_uploads
  FOR SELECT USING (true);
CREATE POLICY "Allow authenticated users to manage file uploads" ON file_uploads
  FOR ALL USING (auth.role() = 'authenticated');

-- Step 4: Grant necessary permissions
GRANT SELECT ON materials TO anon, authenticated;
GRANT ALL ON materials TO authenticated;
GRANT SELECT ON hardware_components TO anon, authenticated;
GRANT ALL ON hardware_components TO authenticated;
GRANT SELECT ON patterns TO anon, authenticated;
GRANT ALL ON patterns TO authenticated;
GRANT SELECT ON gallery_projects TO anon, authenticated;
GRANT ALL ON gallery_projects TO authenticated;
GRANT SELECT ON file_uploads TO anon, authenticated;
GRANT ALL ON file_uploads TO authenticated;

-- Step 5: Insert some test data if tables are empty
INSERT INTO materials (id, name, description, material_category, color, finish_type, is_active, created_at, updated_at)
VALUES 
  (gen_random_uuid(), 'Oak Plywood', 'High-quality oak plywood for furniture', 'Wood', 'Natural', 'Smooth', true, now(), now()),
  (gen_random_uuid(), 'Maple Veneer', 'Premium maple veneer sheets', 'Wood', 'Light', 'Polished', true, now(), now()),
  (gen_random_uuid(), 'Pine Board', 'Solid pine lumber boards', 'Wood', 'Natural', 'Raw', true, now(), now())
ON CONFLICT (id) DO NOTHING;

INSERT INTO hardware_components (id, name, description, hardware_category, brand, is_active, created_at, updated_at)
VALUES 
  (gen_random_uuid(), 'Soft Close Hinge', 'Premium soft-close cabinet hinge', 'Hinges', 'Blum', true, now(), now()),
  (gen_random_uuid(), 'Drawer Slide', 'Full extension drawer slide', 'Slides', 'Accuride', true, now(), now()),
  (gen_random_uuid(), 'Cabinet Handle', 'Modern stainless steel handle', 'Handles', 'Hafele', true, now(), now())
ON CONFLICT (id) DO NOTHING;

INSERT INTO patterns (id, name, description, pattern_category, wood_type, seamless, is_active, created_at, updated_at)
VALUES 
  (gen_random_uuid(), 'Oak Grain', 'Natural oak wood grain pattern', 'Wood Grain', 'Oak', true, true, now(), now()),
  (gen_random_uuid(), 'Maple Texture', 'Light maple wood texture', 'Wood Grain', 'Maple', true, true, now(), now()),
  (gen_random_uuid(), 'Walnut Pattern', 'Rich walnut wood pattern', 'Wood Grain', 'Walnut', true, true, now(), now())
ON CONFLICT (id) DO NOTHING;

-- Step 6: Verify the fix
SELECT 'Materials count: ' || count(*) FROM materials;
SELECT 'Hardware count: ' || count(*) FROM hardware_components;
SELECT 'Patterns count: ' || count(*) FROM patterns;
