-- Update hardware_components table with Supabase storage URLs
-- This replaces the old local paths with proper Supabase storage URLs

-- Get the Supabase URL from environment (you'll need to replace this with your actual project URL)
-- Format: https://[project-id].supabase.co/storage/v1/object/public/hardware-models/

-- Update Kitchen Leg 60
UPDATE hardware_components
SET model_3d_url = CONCAT(
  current_setting('app.supabase_url', true),
  '/storage/v1/object/public/hardware-models/kitchen-leg-60.glb'
)
WHERE name ILIKE '%kitchen%leg%60%' OR model_3d_url LIKE '%kitchen%leg%60%';

-- Update Kitchen Leg 100
UPDATE hardware_components
SET model_3d_url = CONCAT(
  current_setting('app.supabase_url', true),
  '/storage/v1/object/public/hardware-models/kitchen-leg-100.glb'
)
WHERE name ILIKE '%kitchen%leg%100%' OR model_3d_url LIKE '%kitchen%leg%100%';

-- Update Kitchen Leg 120
UPDATE hardware_components
SET model_3d_url = CONCAT(
  current_setting('app.supabase_url', true),
  '/storage/v1/object/public/hardware-models/kitchen-leg-120.glb'
)
WHERE name ILIKE '%kitchen%leg%120%' OR model_3d_url LIKE '%kitchen%leg%120%';

-- Update Round Leg 100
UPDATE hardware_components
SET model_3d_url = CONCAT(
  current_setting('app.supabase_url', true),
  '/storage/v1/object/public/hardware-models/round-leg-100.glb'
)
WHERE name ILIKE '%round%leg%100%' OR model_3d_url LIKE '%round%leg%100%';

-- Update Square Leg 100
UPDATE hardware_components
SET model_3d_url = CONCAT(
  current_setting('app.supabase_url', true),
  '/storage/v1/object/public/hardware-models/square-leg-100.glb'
)
WHERE name ILIKE '%square%leg%100%' OR model_3d_url LIKE '%square%leg%100%';

-- Update Blazic Leg
UPDATE hardware_components
SET model_3d_url = CONCAT(
  current_setting('app.supabase_url', true),
  '/storage/v1/object/public/hardware-models/blazic-leg-detailed.glb'
)
WHERE name ILIKE '%blazic%leg%' OR model_3d_url LIKE '%blazic%leg%';

-- Update Rolling Wheel
UPDATE hardware_components
SET model_3d_url = CONCAT(
  current_setting('app.supabase_url', true),
  '/storage/v1/object/public/hardware-models/rolling-wheel-diameter-48.glb'
)
WHERE name ILIKE '%rolling%wheel%' OR model_3d_url LIKE '%rolling%wheel%';

-- Verify the updates
SELECT name, model_3d_url 
FROM hardware_components 
WHERE model_3d_url IS NOT NULL
ORDER BY name;
