-- Check what material-related tables exist in the database
SELECT table_name, column_name, data_type, is_nullable
FROM information_schema.columns 
WHERE table_name LIKE '%material%' OR table_name LIKE '%pattern%'
ORDER BY table_name, ordinal_position;

-- Also check for any tables that might contain material data
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND (table_name LIKE '%material%' OR table_name LIKE '%pattern%' OR table_name LIKE '%wood%');
