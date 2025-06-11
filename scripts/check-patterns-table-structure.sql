-- Check the actual structure of the patterns table
SELECT 
    column_name, 
    data_type, 
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'patterns' 
AND table_schema = 'public'
ORDER BY ordinal_position;

-- Also check if the table exists and has any data
SELECT COUNT(*) as pattern_count FROM patterns;

-- Show a sample of the data to understand the structure
SELECT * FROM patterns LIMIT 3;
