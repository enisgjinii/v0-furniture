-- Check if patterns table exists and has data
SELECT 
    'patterns' as table_name,
    COUNT(*) as row_count 
FROM patterns;

-- Show sample data
SELECT 
    id,
    name,
    category,
    color,
    price_factor,
    created_at
FROM patterns 
ORDER BY created_at DESC 
LIMIT 5;

-- Check if we can insert a test material
INSERT INTO patterns (name, category, color, finish_type, price_factor, description) 
VALUES ('Test Material', 'plywood', '#FFFFFF', 'solid', 1.0, 'Test material for verification')
ON CONFLICT (name) DO UPDATE SET 
    description = 'Updated test material',
    updated_at = NOW();

-- Verify the insert worked
SELECT * FROM patterns WHERE name = 'Test Material';
