-- Get current authenticated user information
SELECT 
    'Current User Info' as info_type,
    auth.uid() as user_id,
    auth.email() as email,
    (SELECT created_at FROM auth.users WHERE id = auth.uid()) as created_at;

-- Also show all users for reference (if you have permission)
SELECT 
    'All Users' as info_type,
    id as user_id,
    email,
    created_at
FROM auth.users
ORDER BY created_at DESC
LIMIT 5;
