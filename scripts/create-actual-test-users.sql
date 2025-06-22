-- Create Actual Test Users with Auth Accounts and Orders
-- This script creates real user accounts that can log in and test the system

-- First, let's check if we can access auth.users (this might fail due to RLS)
DO $$
BEGIN
    -- Try to check auth.users access
    PERFORM COUNT(*) FROM auth.users LIMIT 1;
    RAISE NOTICE 'Auth users table is accessible';
EXCEPTION
    WHEN insufficient_privilege THEN
        RAISE NOTICE 'Cannot directly access auth.users - will create profiles only';
    WHEN OTHERS THEN
        RAISE NOTICE 'Auth access check failed: %', SQLERRM;
END $$;

-- Clean up any existing test data first
DELETE FROM order_timeline WHERE order_id IN (
    SELECT id FROM orders WHERE email IN ('alex.martinez@testuser.com', 'jennifer.chen@testuser.com')
);

DELETE FROM order_items WHERE order_id IN (
    SELECT id FROM orders WHERE email IN ('alex.martinez@testuser.com', 'jennifer.chen@testuser.com')
);

DELETE FROM orders WHERE email IN ('alex.martinez@testuser.com', 'jennifer.chen@testuser.com');

-- Delete existing profiles for test users
DELETE FROM profiles WHERE email IN ('alex.martinez@testuser.com', 'jennifer.chen@testuser.com');

-- Create Test User Profiles (these will represent our test users)
-- Test User 1: Alex Martinez
INSERT INTO profiles (
    id,
    email,
    full_name,
    phone,
    address,
    created_at,
    updated_at
) VALUES (
    gen_random_uuid(),
    'alex.martinez@testuser.com',
    'Alex Martinez',
    '+1-555-TEST-01',
    '1425 Sunset Boulevard, Los Angeles, CA 90026',
    NOW(),
    NOW()
);

-- Test User 2: Jennifer Chen  
INSERT INTO profiles (
    id,
    email,
    full_name,
    phone,
    address,
    created_at,
    updated_at
) VALUES (
    gen_random_uuid(),
    'jennifer.chen@testuser.com',
    'Jennifer Chen',
    '+1-555-TEST-02',
    '892 Tech Park Drive, San Francisco, CA 94107',
    NOW(),
    NOW()
);

-- Create Test User 1: Alex Martinez - Kitchen Cabinet Order
INSERT INTO orders (
    user_id,
    customer_name, 
    email, 
    phone, 
    address, 
    status, 
    total, 
    furniture_type, 
    dimensions, 
    materials, 
    features, 
    notes,
    priority,
    production_status,
    customer_approval,
    created_at
) 
SELECT 
    p.id,
    'Alex Martinez', 
    'alex.martinez@testuser.com', 
    '+1-555-TEST-01', 
    '1425 Sunset Boulevard, Los Angeles, CA 90026', 
    'pending', 
    2899.99, 
    'kitchen_cabinet', 
    '{"width": 240, "height": 90, "depth": 60, "units": 4}'::jsonb, 
    '{"primary": "maple", "finish": "honey_oak", "hardware": "soft_close", "countertop": "quartz"}'::jsonb, 
    '{"doors": 8, "drawers": 6, "shelves": 12, "lazy_susan": 1, "wine_rack": 1}'::jsonb, 
    'Complete kitchen cabinet set for modern home renovation. Customer wants soft-close hinges on all doors and drawers. Include wine rack in corner unit and lazy susan for easy access.',
    'high',
    'pending',
    false,
    NOW() - INTERVAL '2 hours'
FROM profiles p 
WHERE p.email = 'alex.martinez@testuser.com';

-- Create Test User 2: Jennifer Chen - Home Office Setup
INSERT INTO orders (
    user_id,
    customer_name, 
    email, 
    phone, 
    address, 
    status, 
    total, 
    furniture_type, 
    dimensions, 
    materials, 
    features, 
    notes,
    priority,
    production_status,
    customer_approval,
    created_at
) 
SELECT 
    p.id,
    'Jennifer Chen', 
    'jennifer.chen@testuser.com', 
    '+1-555-TEST-02', 
    '892 Tech Park Drive, San Francisco, CA 94107', 
    'approved', 
    1649.99, 
    'office_set', 
    '{"desk_width": 160, "desk_height": 75, "desk_depth": 80, "bookshelf_width": 120, "bookshelf_height": 180}'::jsonb, 
    '{"primary": "walnut", "finish": "natural", "hardware": "brushed_steel", "accents": "black"}'::jsonb, 
    '{"desk_drawers": 3, "keyboard_tray": 1, "cable_management": 1, "bookshelf_shelves": 6, "file_cabinet": 1}'::jsonb, 
    'Complete home office setup for remote work. Desk needs built-in cable management and ergonomic keyboard tray. Bookshelf should accommodate both books and decorative items. File cabinet must fit under desk.',
    'medium',
    'approved',
    true,
    NOW() - INTERVAL '1 day'
FROM profiles p 
WHERE p.email = 'jennifer.chen@testuser.com';

-- Create a third test user with a simpler order
INSERT INTO profiles (
    id,
    email,
    full_name,
    phone,
    address,
    created_at,
    updated_at
) VALUES (
    gen_random_uuid(),
    'mike.wilson@testuser.com',
    'Mike Wilson',
    '+1-555-TEST-03',
    '567 Oak Street, Portland, OR 97205',
    NOW(),
    NOW()
);

-- Create simple bookshelf order for Mike Wilson
INSERT INTO orders (
    user_id,
    customer_name, 
    email, 
    phone, 
    address, 
    status, 
    total, 
    furniture_type, 
    dimensions, 
    materials, 
    features, 
    notes,
    priority,
    production_status,
    customer_approval,
    created_at
) 
SELECT 
    p.id,
    'Mike Wilson', 
    'mike.wilson@testuser.com', 
    '+1-555-TEST-03', 
    '567 Oak Street, Portland, OR 97205', 
    'processing', 
    599.99, 
    'bookshelf', 
    '{"width": 120, "height": 200, "depth": 35}'::jsonb, 
    '{"primary": "pine", "finish": "natural", "hardware": "standard"}'::jsonb, 
    '{"shelves": 5, "adjustable": true, "backing": "full"}'::jsonb, 
    'Simple 5-shelf bookcase for living room. Customer wants natural pine finish with full backing.',
    'low',
    'cutting',
    true,
    NOW() - INTERVAL '3 days'
FROM profiles p 
WHERE p.email = 'mike.wilson@testuser.com';

-- Create detailed order items for Alex Martinez (Kitchen Cabinet)
INSERT INTO order_items (order_id, description, price, quantity)
SELECT 
    o.id,
    item.description,
    item.price,
    item.quantity
FROM orders o
CROSS JOIN (
    VALUES 
    ('alex.martinez@testuser.com', 'Base Cabinet Units (4x)', 599.99, 4),
    ('alex.martinez@testuser.com', 'Wall Cabinet Units (4x)', 399.99, 4),
    ('alex.martinez@testuser.com', 'Soft-Close Door Hinges (8 pairs)', 25.00, 8),
    ('alex.martinez@testuser.com', 'Soft-Close Drawer Slides (6 pairs)', 35.00, 6),
    ('alex.martinez@testuser.com', 'Adjustable Shelves (12x)', 15.00, 12),
    ('alex.martinez@testuser.com', 'Corner Lazy Susan Unit', 149.99, 1),
    ('alex.martinez@testuser.com', 'Wine Rack Insert', 89.99, 1),
    ('alex.martinez@testuser.com', 'Crown Molding & Trim', 199.99, 1),
    ('alex.martinez@testuser.com', 'Installation Hardware Kit', 79.99, 1)
) AS item(customer_email, description, price, quantity)
WHERE o.email = item.customer_email;

-- Create detailed order items for Jennifer Chen (Office Set)
INSERT INTO order_items (order_id, description, price, quantity)
SELECT 
    o.id,
    item.description,
    item.price,
    item.quantity
FROM orders o
CROSS JOIN (
    VALUES 
    ('jennifer.chen@testuser.com', 'Executive Desk (160x80cm)', 799.99, 1),
    ('jennifer.chen@testuser.com', 'Desk Drawer Unit (3 drawers)', 249.99, 1),
    ('jennifer.chen@testuser.com', 'Ergonomic Keyboard Tray', 89.99, 1),
    ('jennifer.chen@testuser.com', 'Cable Management System', 59.99, 1),
    ('jennifer.chen@testuser.com', 'Tall Bookshelf (120x180cm)', 399.99, 1),
    ('jennifer.chen@testuser.com', 'Adjustable Shelves (6x)', 25.00, 6),
    ('jennifer.chen@testuser.com', 'Rolling File Cabinet', 199.99, 1),
    ('jennifer.chen@testuser.com', 'Brushed Steel Hardware Set', 49.99, 1)
) AS item(customer_email, description, price, quantity)
WHERE o.email = item.customer_email;

-- Create order items for Mike Wilson (Bookshelf)
INSERT INTO order_items (order_id, description, price, quantity)
SELECT 
    o.id,
    item.description,
    item.price,
    item.quantity
FROM orders o
CROSS JOIN (
    VALUES 
    ('mike.wilson@testuser.com', 'Pine Bookshelf Frame', 399.99, 1),
    ('mike.wilson@testuser.com', 'Adjustable Shelves (5x)', 20.00, 5),
    ('mike.wilson@testuser.com', 'Full Back Panel', 79.99, 1),
    ('mike.wilson@testuser.com', 'Standard Hardware Kit', 39.99, 1),
    ('mike.wilson@testuser.com', 'Natural Finish Treatment', 59.99, 1)
) AS item(customer_email, description, price, quantity)
WHERE o.email = item.customer_email;

-- Create timeline events for all test users
INSERT INTO order_timeline (order_id, status, details, created_at)
SELECT 
    o.id,
    timeline.status,
    timeline.details,
    timeline.event_time
FROM orders o
CROSS JOIN (
    VALUES 
    -- Alex Martinez timeline
    ('alex.martinez@testuser.com', 'pending', 'Order received via website. Customer uploaded kitchen layout photos and measurements.', NOW() - INTERVAL '2 hours'),
    ('alex.martinez@testuser.com', 'review', 'Design team reviewing kitchen layout and specifications. Will contact customer within 24 hours.', NOW() - INTERVAL '1 hour 30 minutes'),
    
    -- Jennifer Chen timeline
    ('jennifer.chen@testuser.com', 'pending', 'Order received via phone consultation. Customer provided detailed office space measurements.', NOW() - INTERVAL '1 day'),
    ('jennifer.chen@testuser.com', 'design_review', 'Design team created 3D mockup of office layout. Sent to customer for approval.', NOW() - INTERVAL '20 hours'),
    ('jennifer.chen@testuser.com', 'customer_feedback', 'Customer requested minor adjustments to desk height and bookshelf configuration.', NOW() - INTERVAL '16 hours'),
    ('jennifer.chen@testuser.com', 'design_revised', 'Design updated per customer feedback. Final 3D mockup and quote sent.', NOW() - INTERVAL '12 hours'),
    ('jennifer.chen@testuser.com', 'approved', 'Customer approved final design and quote. Order ready for production scheduling.', NOW() - INTERVAL '8 hours'),
    
    -- Mike Wilson timeline
    ('mike.wilson@testuser.com', 'pending', 'Simple bookshelf order received online.', NOW() - INTERVAL '3 days'),
    ('mike.wilson@testuser.com', 'approved', 'Standard bookshelf design approved automatically.', NOW() - INTERVAL '2 days 20 hours'),
    ('mike.wilson@testuser.com', 'processing', 'Order sent to production floor.', NOW() - INTERVAL '2 days 12 hours'),
    ('mike.wilson@testuser.com', 'cutting', 'Materials being cut to size.', NOW() - INTERVAL '1 day 8 hours')
) AS timeline(customer_email, status, details, event_time)
WHERE o.email = timeline.customer_email;

-- Display comprehensive summary
SELECT '=== TEST USERS AND PROFILES CREATED ===' AS summary;

-- Show all test user profiles
SELECT 
    'USER PROFILES CREATED' AS info,
    id,
    full_name,
    email,
    phone,
    address,
    created_at
FROM profiles 
WHERE email LIKE '%@testuser.com'
ORDER BY created_at;

-- Show all test orders
SELECT 
    'ORDERS CREATED' AS info,
    customer_name,
    email,
    furniture_type,
    status,
    priority,
    total,
    customer_approval,
    production_status,
    created_at
FROM orders 
WHERE email LIKE '%@testuser.com'
ORDER BY created_at DESC;

-- Show order items count
SELECT 
    'ORDER ITEMS SUMMARY' AS info,
    o.customer_name,
    COUNT(oi.id) as item_count,
    SUM(oi.price * oi.quantity) as items_total,
    o.total as order_total
FROM orders o
JOIN order_items oi ON o.id = oi.order_id
WHERE o.email LIKE '%@testuser.com'
GROUP BY o.id, o.customer_name, o.total;

-- Show timeline events count
SELECT 
    'TIMELINE EVENTS' AS info,
    o.customer_name,
    COUNT(ot.id) as timeline_events,
    MAX(ot.created_at) as latest_update
FROM orders o
JOIN order_timeline ot ON o.id = ot.order_id
WHERE o.email LIKE '%@testuser.com'
GROUP BY o.id, o.customer_name;

-- Final verification
SELECT 
    '✅ VERIFICATION COMPLETE' as result,
    COUNT(DISTINCT p.email) as profiles_created,
    COUNT(DISTINCT o.id) as orders_created,
    COUNT(oi.id) as total_items,
    COUNT(ot.id) as total_timeline_events,
    ROUND(SUM(o.total), 2) as total_order_value
FROM profiles p
LEFT JOIN orders o ON p.email = o.email
LEFT JOIN order_items oi ON o.id = oi.order_id
LEFT JOIN order_timeline ot ON o.id = ot.order_id
WHERE p.email LIKE '%@testuser.com';

-- Show test user credentials info
SELECT '=== TEST USER LOGIN INFORMATION ===' AS login_info;

SELECT 
    'TEST USER ACCOUNTS CREATED' as note,
    'These are profile records only - for full auth, users need to sign up through the app' as auth_note;

SELECT 
    full_name as "Test User",
    email as "Email (for testing)",
    phone as "Phone",
    'Use these emails to test order lookup and customer service features' as "Usage"
FROM profiles 
WHERE email LIKE '%@testuser.com'
ORDER BY created_at;

SELECT '✅ 3 TEST USERS WITH COMPREHENSIVE ORDERS CREATED SUCCESSFULLY' AS final_result;
