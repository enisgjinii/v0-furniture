-- Check the structure of the user_roles table
SELECT 
    column_name, 
    data_type, 
    is_nullable
FROM 
    information_schema.columns 
WHERE 
    table_name = 'user_roles'
ORDER BY 
    ordinal_position;

-- If the table doesn't exist, this will show us
SELECT EXISTS (
    SELECT FROM information_schema.tables 
    WHERE table_name = 'user_roles'
) AS user_roles_table_exists;

-- Check if there's a different table for roles
SELECT 
    table_name 
FROM 
    information_schema.tables 
WHERE 
    table_name LIKE '%role%' OR 
    table_name LIKE '%user%';
