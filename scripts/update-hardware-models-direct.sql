-- Update hardware_components with correct Supabase storage URLs
-- This maps each hardware component to its corresponding GLB file in the hardware-models bucket

-- First, let's see what we have
SELECT id, name, model_3d_url FROM hardware_components ORDER BY name;

-- Update Kitchen Legs (60mm, 100mm, 120mm)
UPDATE hardware_components 
SET model_3d_url = 'https://' || current_setting('app.supabase_url') || '/storage/v1/object/public/hardware-models/kitchen-leg-60.glb'
WHERE name ILIKE '%kitchen%leg%60%' OR name ILIKE '%kitchen%60%';

UPDATE hardware_components 
SET model_3d_url = 'https://' || current_setting('app.supabase_url') || '/storage/v1/object/public/hardware-models/kitchen-leg-100.glb'
WHERE name ILIKE '%kitchen%leg%100%' OR name ILIKE '%kitchen%100%';

UPDATE hardware_components 
SET model_3d_url = 'https://' || current_setting('app.supabase_url') || '/storage/v1/object/public/hardware-models/kitchen-leg-120.glb'
WHERE name ILIKE '%kitchen%leg%120%' OR name ILIKE '%kitchen%120%';

-- Update Round Leg
UPDATE hardware_components 
SET model_3d_url = 'https://' || current_setting('app.supabase_url') || '/storage/v1/object/public/hardware-models/round-leg-100.glb'
WHERE name ILIKE '%round%leg%';

-- Update Square Leg
UPDATE hardware_components 
SET model_3d_url = 'https://' || current_setting('app.supabase_url') || '/storage/v1/object/public/hardware-models/square-leg-100.glb'
WHERE name ILIKE '%square%leg%';

-- Update Rolling Wheel
UPDATE hardware_components 
SET model_3d_url = 'https://' || current_setting('app.supabase_url') || '/storage/v1/object/public/hardware-models/rolling-wheel-48.glb'
WHERE name ILIKE '%rolling%wheel%' OR name ILIKE '%wheel%';

-- Update Blazic Leg
UPDATE hardware_components 
SET model_3d_url = 'https://' || current_setting('app.supabase_url') || '/storage/v1/object/public/hardware-models/blazic-leg-detailed.glb'
WHERE name ILIKE '%blazic%';

-- Update Clothes Rail
UPDATE hardware_components 
SET model_3d_url = 'https://' || current_setting('app.supabase_url') || '/storage/v1/object/public/hardware-models/clothes-rail.glb'
WHERE name ILIKE '%clothes%rail%';

-- Verify the updates
SELECT id, name, model_3d_url FROM hardware_components WHERE model_3d_url IS NOT NULL ORDER BY name;
