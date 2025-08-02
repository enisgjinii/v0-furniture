-- Check the actual structure of the materials table
SELECT 
    'Materials Table Structure' as info,
    column_name,
    data_type,
    character_maximum_length,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_schema = 'public' 
  AND table_name = 'materials'
ORDER BY ordinal_position;

-- Show sample data to understand the structure
SELECT 'Sample Materials Data' as info, * FROM public.materials LIMIT 5;
