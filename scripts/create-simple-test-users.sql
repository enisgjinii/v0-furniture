-- Create Simple Test Users with Orders
-- This creates test user profiles and their orders

-- Clean up existing test data
DELETE FROM order_timeline WHERE order_id IN (
    SELECT id FROM orders WHERE email IN ('alex.martinez@testuser.com', 'jennifer.chen@testuser.com', 'mike.wilson@testuser.com')
);

DELETE FROM order_items WHERE order_id IN (
    SELECT id FROM orders WHERE email IN ('alex.martinez@testuser.com', 'jennifer.chen@testuser.com', 'mike.wilson@testuser.com')
);

DELETE FROM orders WHERE email IN ('alex.martinez@testuser.com', 'jennifer.chen@testuser.com', 'mike.wilson@testuser.com');

DELETE FROM profiles WHERE email IN ('alex.martinez@testuser.com', 'jennifer.chen@testuser.com', 'mike.wilson@testuser.com');

-- Create Test User 1: Alex Martinez
INSERT INTO profiles (
    id, email, full_name, phone, address, created_at, updated_at
) VALUES (
    gen_random_uuid(),
    'alex.martinez@testuser.com',
    'Alex Martinez',
    '+1-555-TEST-01',
    '1425 Sunset Boulevard, Los Angeles, CA 90026',
    NOW(),
    NOW()
);

-- Create Test User 2: Jennifer Chen  
INSERT INTO profiles (
    id, email, full_name, phone, address, created_at, updated_at
) VALUES (
    gen_random_uuid(),
    'jennifer.chen@testuser.com',
    'Jennifer Chen',
    '+1-555-TEST-02',
    '892 Tech Park Drive, San Francisco, CA 94107',
    NOW(),
    NOW()
);

-- Create Test User 3: Mike Wilson
INSERT INTO profiles (
    id, email, full_name, phone, address, created_at, updated_at
) VALUES (
    gen_random_uuid(),
    'mike.wilson@testuser.com',
    'Mike Wilson',
    '+1-555-TEST-03',
    '567 Oak Street, Portland, OR 97205',
    NOW(),
    NOW()
);

-- Create Order for Alex Martinez - Kitchen Cabinet
INSERT INTO orders (
    user_id, customer_name, email, phone, address, status, total, 
    furniture_type, dimensions, materials, features, notes, priority, 
    production_status, customer_approval, created_at
) 
SELECT 
    p.id, 'Alex Martinez', 'alex.martinez@testuser.com', '+1-555-TEST-01', 
    '1425 Sunset Boulevard, Los Angeles, CA 90026', 'pending', 2899.99, 
    'kitchen_cabinet', 
    '{"width": 240, "height": 90, "depth": 60}'::jsonb, 
    '{"primary": "maple", "finish": "honey_oak"}'::jsonb, 
    '{"doors": 8, "drawers": 6, "shelves": 12}'::jsonb, 
    'Complete kitchen cabinet set for modern home renovation', 'high',
    'pending', false, NOW() - INTERVAL '2 hours'
FROM profiles p WHERE p.email = 'alex.martinez@testuser.com';

-- Create Order for Jennifer Chen - Home Office
INSERT INTO orders (
    user_id, customer_name, email, phone, address, status, total, 
    furniture_type, dimensions, materials, features, notes, priority, 
    production_status, customer_approval, created_at
) 
SELECT 
    p.id, 'Jennifer Chen', 'jennifer.chen@testuser.com', '+1-555-TEST-02', 
    '892 Tech Park Drive, San Francisco, CA 94107', 'approved', 1649.99, 
    'office_set', 
    '{"desk_width": 160, "desk_height": 75}'::jsonb, 
    '{"primary": "walnut", "finish": "natural"}'::jsonb, 
    '{"desk_drawers": 3, "keyboard_tray": 1}'::jsonb, 
    'Complete home office setup for remote work', 'medium',
    'approved', true, NOW() - INTERVAL '1 day'
FROM profiles p WHERE p.email = 'jennifer.chen@testuser.com';

-- Create Order for Mike Wilson - Simple Bookshelf
INSERT INTO orders (
    user_id, customer_name, email, phone, address, status, total, 
    furniture_type, dimensions, materials, features, notes, priority, 
    production_status, customer_approval, created_at
) 
SELECT 
    p.id, 'Mike Wilson', 'mike.wilson@testuser.com', '+1-555-TEST-03', 
    '567 Oak Street, Portland, OR 97205', 'processing', 599.99, 
    'bookshelf', 
    '{"width": 120, "height": 200, "depth": 35}'::jsonb, 
    '{"primary": "pine", "finish": "natural"}'::jsonb, 
    '{"shelves": 5, "adjustable": true}'::jsonb, 
    'Simple 5-shelf bookcase for living room', 'low',
    'cutting', true, NOW() - INTERVAL '3 days'
FROM profiles p WHERE p.email = 'mike.wilson@testuser.com';

-- Add some order items
INSERT INTO order_items (order_id, description, price, quantity)
SELECT o.id, 'Kitchen Cabinet Set', 2899.99, 1
FROM orders o WHERE o.email = 'alex.martinez@testuser.com';

INSERT INTO order_items (order_id, description, price, quantity)
SELECT o.id, 'Office Desk', 999.99, 1
FROM orders o WHERE o.email = 'jennifer.chen@testuser.com';

INSERT INTO order_items (order_id, description, price, quantity)
SELECT o.id, 'Bookshelf', 649.99, 1
FROM orders o WHERE o.email = 'jennifer.chen@testuser.com';

INSERT INTO order_items (order_id, description, price, quantity)
SELECT o.id, 'Pine Bookshelf', 599.99, 1
FROM orders o WHERE o.email = 'mike.wilson@testuser.com';

-- Add timeline events
INSERT INTO order_timeline (order_id, status, details, created_at)
SELECT o.id, 'pending', 'Order received and under review', o.created_at
FROM orders o WHERE o.email = 'alex.martinez@testuser.com';

INSERT INTO order_timeline (order_id, status, details, created_at)
SELECT o.id, 'approved', 'Order approved and ready for production', o.created_at + INTERVAL '4 hours'
FROM orders o WHERE o.email = 'jennifer.chen@testuser.com';

INSERT INTO order_timeline (order_id, status, details, created_at)
SELECT o.id, 'processing', 'Production started', o.created_at + INTERVAL '1 day'
FROM orders o WHERE o.email = 'mike.wilson@testuser.com';

-- Show results
SELECT 'TEST USERS CREATED' as result, COUNT(*) as user_count
FROM profiles WHERE email LIKE '%@testuser.com';

SELECT 'TEST ORDERS CREATED' as result, COUNT(*) as order_count
FROM orders WHERE email LIKE '%@testuser.com';

SELECT '✅ TEST USERS AND ORDERS CREATED SUCCESSFULLY' as final_result;
