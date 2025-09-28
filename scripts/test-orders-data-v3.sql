-- Test script to check orders data and user roles
-- Check if we have any orders in the database
SELECT 
    'Orders count' as check_type,
    COUNT(*) as count
FROM orders;

-- Check if we have any users in auth.users
SELECT 
    'Auth users count' as check_type,
    COUNT(*) as count
FROM auth.users;

-- Check user roles setup
SELECT 
    'User roles' as check_type,
    name,
    description
FROM user_roles
ORDER BY name;

-- Check role assignments for dev@setles.si
SELECT 
    'Role assignments for dev@setles.si' as check_type,
    u.email,
    ur.name as role_name,
    ra.assigned_at
FROM auth.users u
JOIN role_assignments ra ON u.id = ra.user_id
JOIN user_roles ur ON ra.role_id = ur.id
WHERE u.email = 'dev@setles.si'
ORDER BY ur.name;

-- Check if dev@setles.si exists in auth.users
SELECT 
    'Dev user check' as check_type,
    id,
    email,
    created_at
FROM auth.users 
WHERE email = 'dev@setles.si';

-- Sample orders data if none exist
INSERT INTO orders (
    id,
    user_id,
    customer_name,
    email,
    phone,
    status,
    total,
    furniture_type,
    dimensions,
    materials,
    features,
    created_at,
    updated_at
) VALUES 
(
    gen_random_uuid(),
    (SELECT id FROM auth.users WHERE email = 'dev@setles.si' LIMIT 1),
    'John Doe',
    'john.doe@example.com',
    '+1234567890',
    'pending',
    1250.00,
    'wardrobe',
    '{"width": 200, "height": 220, "depth": 60}',
    '{"material": "oak", "finish": "natural"}',
    '{"doors": 2, "shelves": 3, "drawers": 2}',
    NOW() - INTERVAL '2 days',
    NOW() - INTERVAL '2 days'
),
(
    gen_random_uuid(),
    (SELECT id FROM auth.users WHERE email = 'dev@setles.si' LIMIT 1),
    'Jane Smith',
    'jane.smith@example.com',
    '+1987654321',
    'processing',
    850.00,
    'desk',
    '{"width": 120, "height": 75, "depth": 60}',
    '{"material": "pine", "finish": "white"}',
    '{"drawers": 1, "cable_management": true}',
    NOW() - INTERVAL '1 day',
    NOW() - INTERVAL '1 day'
),
(
    gen_random_uuid(),
    (SELECT id FROM auth.users WHERE email = 'dev@setles.si' LIMIT 1),
    'Bob Johnson',
    'bob.johnson@example.com',
    '+1122334455',
    'ready',
    2100.00,
    'kitchen_cabinet',
    '{"width": 300, "height": 90, "depth": 35}',
    '{"material": "maple", "finish": "stained"}',
    '{"doors": 4, "shelves": 6, "soft_close": true}',
    NOW() - INTERVAL '5 days',
    NOW() - INTERVAL '1 hour'
)
ON CONFLICT (id) DO NOTHING;

-- Final count check
SELECT 
    'Final orders count' as check_type,
    COUNT(*) as count
FROM orders;
