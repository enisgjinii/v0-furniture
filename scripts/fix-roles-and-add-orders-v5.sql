-- Fix user roles and add sample orders for testing

-- First, ensure all required roles exist
INSERT INTO user_roles (id, name, description, permissions) VALUES
    (gen_random_uuid(), 'admin', 'Administrator with full access', '{"all": true}'),
    (gen_random_uuid(), 'operator', 'Operator with production access', '{"orders": true, "inventory": true}'),
    (gen_random_uuid(), 'user', 'Regular user with basic access', '{"orders": "own"}')
ON CONFLICT (name) DO NOTHING;

-- Get the user ID for dev@setles.si from auth.users
DO $$
DECLARE
    user_uuid uuid;
    admin_role_id uuid;
    operator_role_id uuid;
    user_role_id uuid;
BEGIN
    -- Get user ID from auth.users
    SELECT id INTO user_uuid FROM auth.users WHERE email = 'dev@setles.si';
    
    IF user_uuid IS NULL THEN
        RAISE NOTICE 'User dev@setles.si not found in auth.users';
        RETURN;
    END IF;
    
    -- Ensure user exists in profiles
    INSERT INTO profiles (id, email, full_name, created_at, updated_at)
    VALUES (user_uuid, 'dev@setles.si', 'Dev User', NOW(), NOW())
    ON CONFLICT (id) DO UPDATE SET
        email = EXCLUDED.email,
        updated_at = NOW();
    
    -- Get role IDs
    SELECT id INTO admin_role_id FROM user_roles WHERE name = 'admin';
    SELECT id INTO operator_role_id FROM user_roles WHERE name = 'operator';
    SELECT id INTO user_role_id FROM user_roles WHERE name = 'user';
    
    -- Clear existing role assignments for this user
    DELETE FROM role_assignments WHERE user_id = user_uuid;
    
    -- Assign all three roles to dev@setles.si
    INSERT INTO role_assignments (id, user_id, role_id, assigned_at, assigned_by, notes) VALUES
        (gen_random_uuid(), user_uuid, admin_role_id, NOW(), user_uuid, 'Admin role assignment'),
        (gen_random_uuid(), user_uuid, operator_role_id, NOW(), user_uuid, 'Operator role assignment'),
        (gen_random_uuid(), user_uuid, user_role_id, NOW(), user_uuid, 'User role assignment');
    
    RAISE NOTICE 'Successfully assigned all roles to user: %', user_uuid;
END $$;

-- Add some sample orders if none exist
INSERT INTO orders (
    id, 
    user_id, 
    order_number, 
    customer_name, 
    email, 
    phone,
    status, 
    total, 
    subtotal,
    furniture_type,
    created_at,
    updated_at
) 
SELECT 
    gen_random_uuid(),
    (SELECT id FROM auth.users WHERE email = 'dev@setles.si' LIMIT 1),
    'ORD-' || LPAD((ROW_NUMBER() OVER())::text, 4, '0'),
    'Sample Customer ' || ROW_NUMBER() OVER(),
    'customer' || ROW_NUMBER() OVER() || '@example.com',
    '+386 1 234 567' || ROW_NUMBER() OVER(),
    CASE 
        WHEN ROW_NUMBER() OVER() % 4 = 1 THEN 'pending'
        WHEN ROW_NUMBER() OVER() % 4 = 2 THEN 'in_production'
        WHEN ROW_NUMBER() OVER() % 4 = 3 THEN 'ready'
        ELSE 'completed'
    END,
    (500 + (ROW_NUMBER() OVER() * 100))::numeric,
    (450 + (ROW_NUMBER() OVER() * 90))::numeric,
    CASE 
        WHEN ROW_NUMBER() OVER() % 3 = 1 THEN 'wardrobe'
        WHEN ROW_NUMBER() OVER() % 3 = 2 THEN 'kitchen'
        ELSE 'bookshelf'
    END,
    NOW() - (ROW_NUMBER() OVER() || ' days')::interval,
    NOW() - (ROW_NUMBER() OVER() || ' days')::interval
FROM generate_series(1, 5)
WHERE NOT EXISTS (SELECT 1 FROM orders LIMIT 1);

-- Verify the results
SELECT 'Final Verification:' as check_type;
SELECT 
    p.email,
    ur.name as role_name,
    ra.assigned_at
FROM profiles p
JOIN role_assignments ra ON p.id = ra.user_id
JOIN user_roles ur ON ra.role_id = ur.id
WHERE p.email = 'dev@setles.si'
ORDER BY ur.name;

SELECT 'Orders Added:' as check_type;
SELECT COUNT(*) as total_orders FROM orders;
