-- Check for user-role assignment tables
SELECT 
    table_name,
    column_name,
    data_type
FROM 
    information_schema.columns 
WHERE 
    table_name LIKE '%user%role%' OR 
    table_name LIKE '%role%user%' OR
    table_name = 'user_role_assignments' OR
    table_name = 'profiles'
ORDER BY 
    table_name, ordinal_position;

-- Check if profiles table has role information
SELECT 
    column_name,
    data_type,
    is_nullable
FROM 
    information_schema.columns 
WHERE 
    table_name = 'profiles'
ORDER BY 
    ordinal_position;

-- Look for any tables that might contain user-role relationships
SELECT 
    t.table_name,
    string_agg(c.column_name, ', ') as columns
FROM 
    information_schema.tables t
JOIN 
    information_schema.columns c ON t.table_name = c.table_name
WHERE 
    t.table_schema = 'public' AND
    (c.column_name LIKE '%user%' OR c.column_name LIKE '%role%')
GROUP BY 
    t.table_name
ORDER BY 
    t.table_name;
