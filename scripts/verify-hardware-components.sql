-- Verify hardware components were added
SELECT 
  id,
  name,
  type,
  category,
  height,
  CASE 
    WHEN model_3d_url IS NULL THEN 'No model'
    WHEN model_3d_url LIKE '%supabase%' THEN 'Supabase URL'
    ELSE 'Local path'
  END as model_status,
  created_at
FROM hardware_components
ORDER BY category, type, name;

-- Count by category
SELECT 
  category,
  COUNT(*) as count
FROM hardware_components
GROUP BY category
ORDER BY category;
