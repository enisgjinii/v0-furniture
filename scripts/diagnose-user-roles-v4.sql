-- Diagnostic script to check current user roles and orders
-- This will help us understand why only admin role is showing

-- Check if user exists in profiles
SELECT 'User Profile Check:' as check_type;
SELECT id, email, full_name, created_at 
FROM profiles 
WHERE email = 'dev@setles.si';

-- Check all available roles
SELECT 'Available Roles:' as check_type;
SELECT id, name, description, permissions 
FROM user_roles 
ORDER BY name;

-- Check role assignments for dev@setles.si
SELECT 'Role Assignments for dev@setles.si:' as check_type;
SELECT 
    p.email,
    ur.name as role_name,
    ra.assigned_at,
    ra.notes
FROM profiles p
JOIN role_assignments ra ON p.id = ra.user_id
JOIN user_roles ur ON ra.role_id = ur.id
WHERE p.email = 'dev@setles.si'
ORDER BY ra.assigned_at;

-- Check if there are any orders
SELECT 'Orders Count:' as check_type;
SELECT COUNT(*) as total_orders FROM orders;

-- Check recent orders
SELECT 'Recent Orders:' as check_type;
SELECT 
    id,
    order_number,
    customer_name,
    email,
    status,
    total,
    created_at
FROM orders 
ORDER BY created_at DESC 
LIMIT 5;

-- Check if dev@setles.si user ID exists in auth.users (this might be the issue)
SELECT 'Auth Users Check:' as check_type;
SELECT 
    id,
    email,
    created_at,
    email_confirmed_at
FROM auth.users 
WHERE email = 'dev@setles.si';
