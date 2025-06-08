-- Check the structure of the patterns table
SELECT 
    column_name, 
    data_type, 
    is_nullable
FROM 
    information_schema.columns
WHERE 
    table_name = 'patterns'
ORDER BY 
    ordinal_position;

-- Check a sample row to see what data is actually in there
SELECT * FROM patterns LIMIT 1;
