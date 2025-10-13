-- Update hardware components with correct Supabase storage URLs
-- Replace YOUR_PROJECT_ID with your actual Supabase project ID from SUPABASE_URL

-- Kitchen Legs
UPDATE hardware_components 
SET model_3d_url = 'https://YOUR_PROJECT_ID.supabase.co/storage/v1/object/public/hardware-models/kitchen-leg-60.glb'
WHERE name ILIKE '%kitchen%leg%60%' OR model_3d_url LIKE '%kitchen%leg%60%';

UPDATE hardware_components 
SET model_3d_url = 'https://YOUR_PROJECT_ID.supabase.co/storage/v1/object/public/hardware-models/kitchen-leg-100.glb'
WHERE name ILIKE '%kitchen%leg%100%' OR model_3d_url LIKE '%kitchen%leg%100%';

UPDATE hardware_components 
SET model_3d_url = 'https://YOUR_PROJECT_ID.supabase.co/storage/v1/object/public/hardware-models/kitchen-leg-120.glb'
WHERE name ILIKE '%kitchen%leg%120%' OR model_3d_url LIKE '%kitchen%leg%120%';

-- Round Leg
UPDATE hardware_components 
SET model_3d_url = 'https://YOUR_PROJECT_ID.supabase.co/storage/v1/object/public/hardware-models/round-leg-100.glb'
WHERE name ILIKE '%round%leg%' OR model_3d_url LIKE '%round%leg%';

-- Square Leg
UPDATE hardware_components 
SET model_3d_url = 'https://YOUR_PROJECT_ID.supabase.co/storage/v1/object/public/hardware-models/square-leg-100.glb'
WHERE name ILIKE '%square%leg%' OR model_3d_url LIKE '%square%leg%';

-- Rolling Wheel
UPDATE hardware_components 
SET model_3d_url = 'https://YOUR_PROJECT_ID.supabase.co/storage/v1/object/public/hardware-models/rolling-wheel-48.glb'
WHERE name ILIKE '%rolling%wheel%' OR name ILIKE '%wheel%' OR model_3d_url LIKE '%wheel%';

-- Clothes Rail
UPDATE hardware_components 
SET model_3d_url = 'https://YOUR_PROJECT_ID.supabase.co/storage/v1/object/public/hardware-models/clothes-rail.glb'
WHERE name ILIKE '%clothes%rail%' OR model_3d_url LIKE '%clothes%rail%';

-- Verify updates
SELECT 
  name,
  model_3d_url
FROM hardware_components
WHERE model_3d_url IS NOT NULL
ORDER BY name;
