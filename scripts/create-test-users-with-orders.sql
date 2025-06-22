-- Create Test Users and Orders for Product Testing
-- This script creates 2 realistic test users with comprehensive order data

-- Clean up any existing test users first
DELETE FROM order_timeline WHERE order_id IN (
    SELECT id FROM orders WHERE email IN ('alex.martinez@testuser.com', 'jennifer.chen@testuser.com')
);

DELETE FROM order_items WHERE order_id IN (
    SELECT id FROM orders WHERE email IN ('alex.martinez@testuser.com', 'jennifer.chen@testuser.com')
);

DELETE FROM orders WHERE email IN ('alex.martinez@testuser.com', 'jennifer.chen@testuser.com');

-- Create Test User 1: Alex Martinez - Kitchen Cabinet Order
INSERT INTO orders (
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
) VALUES (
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
);

-- Create Test User 2: Jennifer Chen - Home Office Setup
INSERT INTO orders (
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
) VALUES (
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
);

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

-- Create timeline events for Alex Martinez (recent order)
INSERT INTO order_timeline (order_id, status, details, created_at)
SELECT 
    o.id,
    timeline.status,
    timeline.details,
    timeline.event_time
FROM orders o
CROSS JOIN (
    VALUES 
    ('alex.martinez@testuser.com', 'pending', 'Order received via website. Customer uploaded kitchen layout photos and measurements.', NOW() - INTERVAL '2 hours'),
    ('alex.martinez@testuser.com', 'review', 'Design team reviewing kitchen layout and specifications. Will contact customer within 24 hours.', NOW() - INTERVAL '1 hour 30 minutes')
) AS timeline(customer_email, status, details, event_time)
WHERE o.email = timeline.customer_email;

-- Create timeline events for Jennifer Chen (approved order)
INSERT INTO order_timeline (order_id, status, details, created_at)
SELECT 
    o.id,
    timeline.status,
    timeline.details,
    timeline.event_time
FROM orders o
CROSS JOIN (
    VALUES 
    ('jennifer.chen@testuser.com', 'pending', 'Order received via phone consultation. Customer provided detailed office space measurements.', NOW() - INTERVAL '1 day'),
    ('jennifer.chen@testuser.com', 'design_review', 'Design team created 3D mockup of office layout. Sent to customer for approval.', NOW() - INTERVAL '20 hours'),
    ('jennifer.chen@testuser.com', 'customer_feedback', 'Customer requested minor adjustments to desk height and bookshelf configuration.', NOW() - INTERVAL '16 hours'),
    ('jennifer.chen@testuser.com', 'design_revised', 'Design updated per customer feedback. Final 3D mockup and quote sent.', NOW() - INTERVAL '12 hours'),
    ('jennifer.chen@testuser.com', 'approved', 'Customer approved final design and quote. Order ready for production scheduling.', NOW() - INTERVAL '8 hours')
) AS timeline(customer_email, status, details, event_time)
WHERE o.email = timeline.customer_email;

-- Display comprehensive summary of test users and orders
SELECT '=== TEST USERS AND ORDERS CREATED ===' AS summary;

-- Show test users summary
SELECT 
    'TEST USERS CREATED' AS info,
    COUNT(DISTINCT customer_name) as total_users,
    COUNT(*) as total_orders,
    ROUND(SUM(total), 2) as combined_order_value
FROM orders 
WHERE email LIKE '%@testuser.com';

-- Show detailed order information
SELECT '=== DETAILED ORDER INFORMATION ===' AS details;

SELECT 
    customer_name,
    email,
    phone,
    furniture_type,
    status,
    priority,
    total,
    customer_approval,
    created_at,
    CASE 
        WHEN created_at >= NOW() - INTERVAL '6 hours' THEN 'Very Recent'
        WHEN created_at >= NOW() - INTERVAL '1 day' THEN 'Recent'
        ELSE 'Older'
    END as recency
FROM orders 
WHERE email LIKE '%@testuser.com'
ORDER BY created_at DESC;

-- Show order items breakdown
SELECT '=== ORDER ITEMS BREAKDOWN ===' AS items;

SELECT 
    o.customer_name,
    o.furniture_type,
    COUNT(oi.id) as item_count,
    SUM(oi.price * oi.quantity) as items_total,
    o.total as order_total,
    CASE 
        WHEN SUM(oi.price * oi.quantity) = o.total THEN '✅ Matches'
        ELSE '⚠️ Mismatch'
    END as total_check
FROM orders o
JOIN order_items oi ON o.id = oi.order_id
WHERE o.email LIKE '%@testuser.com'
GROUP BY o.id, o.customer_name, o.furniture_type, o.total;

-- Show timeline activity
SELECT '=== TIMELINE ACTIVITY ===' AS timeline;

SELECT 
    o.customer_name,
    ot.status,
    ot.details,
    ot.created_at,
    EXTRACT(EPOCH FROM (NOW() - ot.created_at))/3600 as hours_ago
FROM order_timeline ot
JOIN orders o ON ot.order_id = o.id
WHERE o.email LIKE '%@testuser.com'
ORDER BY ot.created_at DESC;

-- Show customer profiles for testing
SELECT '=== CUSTOMER PROFILES FOR TESTING ===' AS profiles;

SELECT 
    customer_name,
    email,
    phone,
    address,
    'Test User - Kitchen Renovation' as profile_type,
    'High-value customer, detail-oriented, wants premium finishes' as notes
FROM orders 
WHERE email = 'alex.martinez@testuser.com'

UNION ALL

SELECT 
    customer_name,
    email,
    phone,
    address,
    'Test User - Home Office Setup' as profile_type,
    'Remote worker, ergonomic focus, tech-savvy, values functionality' as notes
FROM orders 
WHERE email = 'jennifer.chen@testuser.com';

-- Show testing scenarios
SELECT '=== TESTING SCENARIOS ===' AS scenarios;

SELECT 
    'Alex Martinez Kitchen Cabinet Order' as scenario,
    'Test new order processing, customer communication, design approval workflow' as test_focus,
    'pending → design_review → customer_approval → processing → ready → delivered' as expected_flow;

SELECT 
    'Jennifer Chen Office Set Order' as scenario,
    'Test approved order production, status updates, timeline tracking' as test_focus,
    'approved → processing → assembly → quality_check → ready → shipped → delivered' as expected_flow;

SELECT '✅ TEST USERS AND COMPREHENSIVE ORDERS CREATED SUCCESSFULLY' AS result;

-- Final verification
SELECT 
    'VERIFICATION' as check_type,
    COUNT(DISTINCT o.email) as unique_customers,
    COUNT(o.id) as total_orders,
    COUNT(oi.id) as total_items,
    COUNT(ot.id) as total_timeline_events,
    ROUND(SUM(o.total), 2) as total_order_value
FROM orders o
LEFT JOIN order_items oi ON o.id = oi.order_id
LEFT JOIN order_timeline ot ON o.id = ot.order_id
WHERE o.email LIKE '%@testuser.com';
