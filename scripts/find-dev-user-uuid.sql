-- Find dev user UUID from various sources

-- Check auth.users table for setles.si domain users
SELECT 'Users from auth.users with setles.si domain:' as search_info;
SELECT 
    id,
    email,
    created_at,
    email_confirmed_at,
    last_sign_in_at,
    CASE 
        WHEN email ILIKE '%setles.si%' THEN 'Setles domain user'
        WHEN email ILIKE '%dev%' THEN 'Dev user'
        ELSE 'Other user'
    END as user_type
FROM auth.users 
WHERE email ILIKE '%setles.si%' 
    OR email ILIKE '%dev%'
    OR id = 'a4e79c1c-0386-43e2-92ca-105df9653b7d'
ORDER BY created_at DESC;

-- Check profiles table for setles.si domain users
SELECT 'Users from profiles with setles.si domain:' as search_info;
SELECT 
    id,
    email,
    full_name,
    created_at,
    CASE 
        WHEN email ILIKE '%setles.si%' THEN 'Setles domain user'
        WHEN email ILIKE '%dev%' THEN 'Dev user'
        ELSE 'Other user'
    END as user_type
FROM profiles 
WHERE email ILIKE '%setles.si%' 
    OR email ILIKE '%dev%'
    OR id = 'a4e79c1c-0386-43e2-92ca-105df9653b7d'
ORDER BY created_at DESC;

-- Show all recent users for reference
SELECT 'Recent users from auth.users (last 10):' as recent_users;
SELECT 
    id,
    email,
    created_at,
    last_sign_in_at
FROM auth.users 
ORDER BY created_at DESC 
LIMIT 10;

-- Show existing role assignments if any
SELECT 'Existing role assignments:' as existing_roles;
SELECT 
    ra.user_id,
    au.email,
    ur.name as role_name,
    ra.assigned_at
FROM role_assignments ra
LEFT JOIN auth.users au ON ra.user_id = au.id
LEFT JOIN user_roles ur ON ra.role_id = ur.id
ORDER BY ra.assigned_at DESC;

-- Show all users if no specific matches found
SELECT 'All users in system:' as info;
SELECT 
    id,
    email,
    created_at
FROM auth.users 
ORDER BY created_at DESC
LIMIT 10;
