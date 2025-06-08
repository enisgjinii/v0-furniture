-- Check if patterns table has any data
SELECT COUNT(*) as total_patterns FROM patterns;

-- Show first 5 patterns if any exist
SELECT * FROM patterns LIMIT 5;

-- Show the exact column structure
SELECT 
    column_name, 
    data_type, 
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'patterns' 
AND table_schema = 'public'
ORDER BY ordinal_position;
