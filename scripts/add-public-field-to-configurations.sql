-- Add gallery-related fields to the existing furniture_configurations table
-- This script updates the existing table structure to support gallery functionality

-- Add new columns for gallery functionality
ALTER TABLE furniture_configurations 
ADD COLUMN IF NOT EXISTS is_public BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS description TEXT,
ADD COLUMN IF NOT EXISTS price DECIMAL(10,2),
ADD COLUMN IF NOT EXISTS tags TEXT[],
ADD COLUMN IF NOT EXISTS gallery_images TEXT[],
ADD COLUMN IF NOT EXISTS view_count INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS featured BOOLEAN DEFAULT false;

-- Add indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_furniture_configurations_public 
ON furniture_configurations(is_public) WHERE is_public = true;

CREATE INDEX IF NOT EXISTS idx_furniture_configurations_featured 
ON furniture_configurations(featured) WHERE featured = true;

CREATE INDEX IF NOT EXISTS idx_furniture_configurations_created_at 
ON furniture_configurations(created_at);

-- Update existing records to have some sample gallery data
UPDATE furniture_configurations 
SET 
  is_public = true,
  description = CASE 
    WHEN name ILIKE '%bookshelf%' THEN 'A versatile bookshelf perfect for displaying books and decorative items'
    WHEN name ILIKE '%cabinet%' THEN 'A storage cabinet with ample space for organizing your belongings'
    WHEN name ILIKE '%sideboard%' THEN 'An elegant sideboard ideal for dining rooms and living spaces'
    ELSE 'Custom furniture piece designed with quality and style in mind'
  END,
  tags = CASE 
    WHEN model_config->>'hasDoors' = 'true' THEN ARRAY['storage', 'doors', 'cabinet']
    ELSE ARRAY['open', 'display', 'shelving']
  END,
  price = CASE 
    WHEN (dimensions->>'width')::integer * (dimensions->>'height')::integer * (dimensions->>'depth')::integer > 500000000 
    THEN 599.00
    WHEN (dimensions->>'width')::integer * (dimensions->>'height')::integer * (dimensions->>'depth')::integer > 200000000 
    THEN 399.00
    ELSE 299.00
  END
WHERE name IS NOT NULL 
  AND name != 'Default Cabinet'
  AND is_public IS NULL;

-- Insert some sample gallery items if the table is empty
INSERT INTO furniture_configurations (
  id, name, user_id, furniture_type, dimensions, materials, configuration, model_config, 
  is_public, description, price, tags, created_at
) VALUES 
(
  uuid_generate_v4(),
  'Modern Oak Bookshelf',
  (SELECT id FROM auth.users LIMIT 1), -- Use first available user
  'closet',
  '{"width": 800, "height": 1800, "depth": 350}',
  '{"type": "oak", "finish": "natural"}',
  '{"hasDoors": false, "hasBackPanel": true, "shelfCount": 4, "doorStyle": "flat", "hingeType": "standard"}',
  '{"width": 800, "height": 1800, "depth": 350, "hasDoors": false, "hasBackPanel": true, "shelfCount": 4}',
  true,
  'A sleek bookshelf with adjustable shelves, perfect for displaying books and decorative items.',
  349.00,
  ARRAY['oak', 'natural', 'open', 'bookshelf'],
  NOW()
),
(
  uuid_generate_v4(),
  'Walnut Storage Cabinet',
  (SELECT id FROM auth.users LIMIT 1),
  'cabinet',
  '{"width": 1200, "height": 900, "depth": 450}',
  '{"type": "walnut", "finish": "glossy"}',
  '{"hasDoors": true, "hasBackPanel": true, "shelfCount": 2, "doorStyle": "shaker", "hingeType": "blum"}',
  '{"width": 1200, "height": 900, "depth": 450, "hasDoors": true, "hasBackPanel": true, "shelfCount": 2}',
  true,
  'A versatile storage cabinet with both open shelving and closed compartments.',
  529.00,
  ARRAY['walnut', 'glossy', 'doors', 'storage'],
  NOW()
),
(
  uuid_generate_v4(),
  'Pine Media Sideboard',
  (SELECT id FROM auth.users LIMIT 1),
  'sideboard',
  '{"width": 1600, "height": 600, "depth": 450}',
  '{"type": "pine", "finish": "matte"}',
  '{"hasDoors": true, "hasBackPanel": true, "shelfCount": 1, "doorStyle": "flat", "hingeType": "soft-close"}',
  '{"width": 1600, "height": 600, "depth": 450, "hasDoors": true, "hasBackPanel": true, "shelfCount": 1}',
  true,
  'A stylish sideboard with ample storage for media equipment and accessories.',
  649.00,
  ARRAY['pine', 'matte', 'doors', 'media'],
  NOW()
)
ON CONFLICT (id) DO NOTHING;

-- Create a view for easy gallery queries
CREATE OR REPLACE VIEW gallery_items AS
SELECT 
  id,
  name,
  description,
  price,
  tags,
  dimensions,
  materials,
  configuration,
  model_config,
  gallery_images,
  view_count,
  featured,
  created_at,
  updated_at
FROM furniture_configurations 
WHERE is_public = true
ORDER BY featured DESC, created_at DESC;

-- Grant permissions for the view
GRANT SELECT ON gallery_items TO authenticated;
GRANT SELECT ON gallery_items TO anon;
