-- Query all hardware components to see current state
SELECT 
  id,
  name,
  hardware_category,
  model_3d_url,
  model_url,
  is_active
FROM hardware_components
ORDER BY name;
