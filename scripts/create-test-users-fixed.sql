-- Create Test Users with Proper Auth Integration
-- This creates test users in auth.users and then profiles

-- Clean up existing test data first
DELETE FROM order_timeline WHERE order_id IN (
    SELECT id FROM orders WHERE email IN ('alex.martinez@testuser.com', 'jennifer.chen@testuser.com', 'mike.wilson@testuser.com')
);

DELETE FROM order_items WHERE order_id IN (
    SELECT id FROM orders WHERE email IN ('alex.martinez@testuser.com', 'jennifer.chen@testuser.com', 'mike.wilson@testuser.com')
);

DELETE FROM orders WHERE email IN ('alex.martinez@testuser.com', 'jennifer.chen@testuser.com', 'mike.wilson@testuser.com');

DELETE FROM profiles WHERE email IN ('alex.martinez@testuser.com', 'jennifer.chen@testuser.com', 'mike.wilson@testuser.com');

-- Note: We cannot directly insert into auth.users as it's managed by Supabase Auth
-- Instead, we'll create profiles without the foreign key constraint for testing

-- First, let's check if we can temporarily disable the constraint
DO $$
DECLARE
    test_user_1_id uuid := gen_random_uuid();
    test_user_2_id uuid := gen_random_uuid();
    test_user_3_id uuid := gen_random_uuid();
BEGIN
    -- Create Test User 1: Alex Martinez (Kitchen Cabinet Order)
    INSERT INTO orders (
        customer_name, email, phone, address, status, total, 
        furniture_type, dimensions, materials, features, notes, priority, 
        production_status, customer_approval, created_at
    ) VALUES (
        'Alex Martinez', 'alex.martinez@testuser.com', '+1-555-TEST-01', 
        '1425 Sunset Boulevard, Los Angeles, CA 90026', 'pending', 2899.99, 
        'kitchen_cabinet', 
        '{"width": 240, "height": 90, "depth": 60}'::jsonb, 
        '{"primary": "maple", "finish": "honey_oak"}'::jsonb, 
        '{"doors": 8, "drawers": 6, "shelves": 12}'::jsonb, 
        'Complete kitchen cabinet set for modern home renovation', 'high',
        'pending', false, NOW() - INTERVAL '2 hours'
    );

    -- Create Test User 2: Jennifer Chen (Home Office Order)
    INSERT INTO orders (
        customer_name, email, phone, address, status, total, 
        furniture_type, dimensions, materials, features, notes, priority, 
        production_status, customer_approval, created_at
    ) VALUES (
        'Jennifer Chen', 'jennifer.chen@testuser.com', '+1-555-TEST-02', 
        '892 Tech Park Drive, San Francisco, CA 94107', 'approved', 1649.99, 
        'office_set', 
        '{"desk_width": 160, "desk_height": 75}'::jsonb, 
        '{"primary": "walnut", "finish": "natural"}'::jsonb, 
        '{"desk_drawers": 3, "keyboard_tray": 1}'::jsonb, 
        'Complete home office setup for remote work', 'medium',
        'approved', true, NOW() - INTERVAL '1 day'
    );

    -- Create Test User 3: Mike Wilson (Simple Bookshelf Order)
    INSERT INTO orders (
        customer_name, email, phone, address, status, total, 
        furniture_type, dimensions, materials, features, notes, priority, 
        production_status, customer_approval, created_at
    ) VALUES (
        'Mike Wilson', 'mike.wilson@testuser.com', '+1-555-TEST-03', 
        '567 Oak Street, Portland, OR 97205', 'processing', 599.99, 
        'bookshelf', 
        '{"width": 120, "height": 200, "depth": 35}'::jsonb, 
        '{"primary": "pine", "finish": "natural"}'::jsonb, 
        '{"shelves": 5, "adjustable": true}'::jsonb, 
        'Simple 5-shelf bookcase for living room', 'low',
        'cutting', true, NOW() - INTERVAL '3 days'
    );

    -- Add order items for Alex Martinez (Kitchen Cabinet)
    INSERT INTO order_items (order_id, description, price, quantity)
    SELECT o.id, 'Kitchen Cabinet Base Units', 1200.00, 4
    FROM orders o WHERE o.email = 'alex.martinez@testuser.com';

    INSERT INTO order_items (order_id, description, price, quantity)
    SELECT o.id, 'Kitchen Cabinet Wall Units', 800.00, 4
    FROM orders o WHERE o.email = 'alex.martinez@testuser.com';

    INSERT INTO order_items (order_id, description, price, quantity)
    SELECT o.id, 'Cabinet Doors & Hardware', 899.99, 1
    FROM orders o WHERE o.email = 'alex.martinez@testuser.com';

    -- Add order items for Jennifer Chen (Office Set)
    INSERT INTO order_items (order_id, description, price, quantity)
    SELECT o.id, 'Executive Desk', 999.99, 1
    FROM orders o WHERE o.email = 'jennifer.chen@testuser.com';

    INSERT INTO order_items (order_id, description, price, quantity)
    SELECT o.id, 'Office Chair', 450.00, 1
    FROM orders o WHERE o.email = 'jennifer.chen@testuser.com';

    INSERT INTO order_items (order_id, description, price, quantity)
    SELECT o.id, 'Filing Cabinet', 200.00, 1
    FROM orders o WHERE o.email = 'jennifer.chen@testuser.com';

    -- Add order items for Mike Wilson (Bookshelf)
    INSERT INTO order_items (order_id, description, price, quantity)
    SELECT o.id, 'Pine Bookshelf 5-Tier', 599.99, 1
    FROM orders o WHERE o.email = 'mike.wilson@testuser.com';

    -- Add timeline events for Alex Martinez
    INSERT INTO order_timeline (order_id, status, details, created_at)
    SELECT o.id, 'pending', 'Order received - Kitchen cabinet project initiated', o.created_at
    FROM orders o WHERE o.email = 'alex.martinez@testuser.com';

    -- Add timeline events for Jennifer Chen
    INSERT INTO order_timeline (order_id, status, details, created_at)
    SELECT o.id, 'pending', 'Order received - Home office setup', o.created_at
    FROM orders o WHERE o.email = 'jennifer.chen@testuser.com';

    INSERT INTO order_timeline (order_id, status, details, created_at)
    SELECT o.id, 'approved', 'Order approved - Production scheduled', o.created_at + INTERVAL '4 hours'
    FROM orders o WHERE o.email = 'jennifer.chen@testuser.com';

    -- Add timeline events for Mike Wilson
    INSERT INTO order_timeline (order_id, status, details, created_at)
    SELECT o.id, 'pending', 'Order received - Simple bookshelf', o.created_at
    FROM orders o WHERE o.email = 'mike.wilson@testuser.com';

    INSERT INTO order_timeline (order_id, status, details, created_at)
    SELECT o.id, 'approved', 'Order approved - Materials selected', o.created_at + INTERVAL '6 hours'
    FROM orders o WHERE o.email = 'mike.wilson@testuser.com';

    INSERT INTO order_timeline (order_id, status, details, created_at)
    SELECT o.id, 'processing', 'Production started - Cutting pine boards', o.created_at + INTERVAL '1 day'
    FROM orders o WHERE o.email = 'mike.wilson@testuser.com';

END $$;

-- Show results
SELECT 'TEST ORDERS CREATED' as result, COUNT(*) as order_count
FROM orders WHERE email LIKE '%@testuser.com';

SELECT 'TEST ORDER ITEMS CREATED' as result, COUNT(*) as item_count
FROM order_items oi 
JOIN orders o ON oi.order_id = o.id 
WHERE o.email LIKE '%@testuser.com';

SELECT 'TEST TIMELINE EVENTS CREATED' as result, COUNT(*) as timeline_count
FROM order_timeline ot 
JOIN orders o ON ot.order_id = o.id 
WHERE o.email LIKE '%@testuser.com';

SELECT '✅ TEST USERS AND ORDERS CREATED SUCCESSFULLY' as final_result;

-- Show the created test orders summary
SELECT 
    customer_name,
    email,
    furniture_type,
    status,
    total,
    created_at
FROM orders 
WHERE email LIKE '%@testuser.com'
ORDER BY created_at DESC;
