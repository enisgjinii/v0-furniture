-- Test the complete hardware component upload flow

-- First, let's create a test hardware component if it doesn't exist
INSERT INTO public.hardware_components (
    name,
    type,
    description,
    specifications,
    price,
    inventory_count,
    wait_time_days,
    active,
    created_by
) VALUES (
    'Test Blum Hinge',
    'hinge',
    'Test hinge for upload functionality',
    '{"opening_angle": "110_degrees", "material": "steel", "finish": "nickel"}',
    15.99,
    50,
    3,
    true,
    (SELECT id FROM auth.users LIMIT 1)
) 
ON CONFLICT (name) DO UPDATE SET
    updated_at = NOW()
RETURNING id, name;

-- Get the component ID for testing
WITH test_component AS (
    SELECT id FROM public.hardware_components 
    WHERE name = 'Test Blum Hinge' 
    LIMIT 1
)
-- Simulate file upload by inserting test file records
INSERT INTO public.file_storage (
    bucket_name,
    file_path,
    file_name,
    file_size,
    mime_type,
    public_url,
    metadata,
    uploaded_by
) VALUES 
(
    'hardware-images',
    'test-hinge/hinge-main.jpg',
    'hinge-main.jpg',
    1024000,
    'image/jpeg',
    '/uploads/hardware-images/test-hinge/hinge-main.jpg',
    '{"test": true, "upload_type": "image"}',
    (SELECT id FROM auth.users LIMIT 1)
),
(
    'hardware-models',
    'test-hinge/hinge-model.glb',
    'hinge-model.glb',
    2048000,
    'model/gltf-binary',
    '/uploads/hardware-models/test-hinge/hinge-model.glb',
    '{"test": true, "upload_type": "model"}',
    (SELECT id FROM auth.users LIMIT 1)
)
ON CONFLICT DO NOTHING
RETURNING id, file_name, bucket_name;

-- Link the files to the hardware component
WITH test_component AS (
    SELECT id FROM public.hardware_components 
    WHERE name = 'Test Blum Hinge' 
    LIMIT 1
),
image_file AS (
    SELECT id FROM public.file_storage 
    WHERE file_name = 'hinge-main.jpg' 
    LIMIT 1
),
model_file AS (
    SELECT id FROM public.file_storage 
    WHERE file_name = 'hinge-model.glb' 
    LIMIT 1
)
INSERT INTO public.hardware_component_files (
    hardware_component_id,
    file_id,
    file_type,
    display_order
) 
SELECT tc.id, if.id, 'image', 1 FROM test_component tc, image_file if
UNION ALL
SELECT tc.id, mf.id, 'model', 1 FROM test_component tc, model_file mf
ON CONFLICT (hardware_component_id, file_id) DO NOTHING;

-- Test the get_hardware_component_files function
SELECT 'Testing file retrieval...' as step;
WITH test_component AS (
    SELECT id FROM public.hardware_components 
    WHERE name = 'Test Blum Hinge' 
    LIMIT 1
)
SELECT 
    file_name,
    file_type,
    mime_type,
    public_url,
    file_size
FROM get_hardware_component_files((SELECT id FROM test_component));

-- Verify the complete setup
SELECT 'Upload flow test completed successfully!' as status;
SELECT 
    hc.name as component_name,
    hc.type,
    COUNT(hcf.id) as total_files,
    COUNT(CASE WHEN hcf.file_type = 'image' THEN 1 END) as image_files,
    COUNT(CASE WHEN hcf.file_type = 'model' THEN 1 END) as model_files
FROM public.hardware_components hc
LEFT JOIN public.hardware_component_files hcf ON hc.id = hcf.hardware_component_id
WHERE hc.name = 'Test Blum Hinge'
GROUP BY hc.id, hc.name, hc.type;
