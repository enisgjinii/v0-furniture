-- Check all hardware components and their model URLs
SELECT 
  id,
  name,
  hardware_category,
  model_url,
  model_3d_url,
  is_active,
  created_at
FROM hardware_components
ORDER BY created_at DESC;
