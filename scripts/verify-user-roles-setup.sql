-- Verify user_roles table
SELECT 'Checking user_roles table...' as step;
SELECT id, name, description FROM user_roles ORDER BY name;

-- Verify role_assignments table
SELECT 'Checking role_assignments table...' as step;
SELECT 
    ra.id,
    ra.user_id,
    ur.name as role_name,
    ra.assigned_at,
    ra.notes
FROM role_assignments ra
JOIN user_roles ur ON ra.role_id = ur.id
ORDER BY ra.assigned_at DESC;

-- Test RPC functions
SELECT 'Testing has_role function...' as step;
SELECT has_role('admin') as is_admin, has_role('operator') as is_operator, has_role('user') as is_user;

SELECT 'Testing get_user_roles function...' as step;
SELECT * FROM get_user_roles();

-- Check specific user assignments
SELECT 'Checking assignments for target user...' as step;
SELECT 
    u.email,
    ur.name as role_name,
    ra.assigned_at
FROM auth.users u
JOIN role_assignments ra ON u.id = ra.user_id
JOIN user_roles ur ON ra.role_id = ur.id
WHERE u.id = 'a4e79c1c-0386-43e2-92ca-105df9653b7d';

-- Test admin functions (if current user is admin)
SELECT 'Testing admin functions...' as step;
SELECT * FROM get_users_with_roles() LIMIT 5;

SELECT 'Verification completed' as result;
