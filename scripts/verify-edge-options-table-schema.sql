-- Verify the actual schema of the edge_options table
SELECT 
  column_name,
  data_type,
  is_nullable,
  column_default,
  character_maximum_length
FROM information_schema.columns 
WHERE table_schema = 'public' 
AND table_name = 'edge_options'
ORDER BY ordinal_position;

-- Check if there are any views or other objects that might be causing confusion
SELECT 
  table_name,
  table_type
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name LIKE '%edge%'
ORDER BY table_name;

-- Verify the table exists and has data
SELECT 
  COUNT(*) as total_records,
  COUNT(CASE WHEN active = true THEN 1 END) as active_records
FROM public.edge_options;

-- Show a sample of the actual data structure
SELECT 
  id,
  name,
  price_per_meter,
  compatible_materials,
  active,
  created_at
FROM public.edge_options 
LIMIT 3;
