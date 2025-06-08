-- Insert some test materials into the patterns table if they don't exist
INSERT INTO patterns (name, category, color, thumbnail_url, finish_type, price_factor)
VALUES
  ('Oak Veneer', 'veneer', '#D4BE9C', NULL, 'wood', 1.8),
  ('Walnut Solid', 'solid-wood', '#5C4033', NULL, 'wood', 2.0),
  ('White Melamine', 'melamine', '#FFFFFF', NULL, 'laminate', 1.2),
  ('Black Laminate', 'laminate', '#222222', NULL, 'laminate', 1.3),
  ('Maple Plywood', 'plywood', '#F8E9C9', NULL, 'wood', 1.5)
ON CONFLICT (name) DO NOTHING;

-- Check what we have in the patterns table
SELECT id, name, category, color, finish_type, price_factor, created_at 
FROM patterns 
ORDER BY name;
