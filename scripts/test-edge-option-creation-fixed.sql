-- Test creating an edge option with the exact schema
INSERT INTO public.edge_options (
  name,
  description,
  price_per_meter,
  compatible_materials,
  images,
  thumbnail_url,
  active,
  metadata,
  created_by
) VALUES (
  'Test Edge Option',
  'A test edge option for verification',
  5.99,
  ARRAY['Wood', 'MDF'],
  '[]'::jsonb,
  null,
  true,
  '{}'::jsonb,
  auth.uid()
);

-- Verify the insertion worked
SELECT 
  id,
  name,
  description,
  price_per_meter,
  compatible_materials,
  active,
  created_by
FROM public.edge_options 
WHERE name = 'Test Edge Option';

-- Clean up the test record
DELETE FROM public.edge_options WHERE name = 'Test Edge Option';
