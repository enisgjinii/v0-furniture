-- Check the current schema of the patterns table
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'patterns' 
    AND table_schema = 'public'
ORDER BY ordinal_position;

-- Also check if the table exists at all
SELECT EXISTS (
    SELECT FROM information_schema.tables 
    WHERE table_schema = 'public' 
    AND table_name = 'patterns'
) as patterns_table_exists;

-- Check what data is currently in the patterns table
SELECT 
    id,
    name,
    description,
    CASE 
        WHEN EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'patterns' AND column_name = 'category') 
        THEN 'category column exists'
        ELSE 'category column missing'
    END as category_status,
    created_at
FROM patterns 
LIMIT 5;
