-- Test Orders Flow - Final Version
-- This script creates comprehensive test data for the orders system

-- Clean up any existing test data first
DELETE FROM order_timeline WHERE order_id IN (
    SELECT id FROM orders WHERE email LIKE '%@example.com'
);

DELETE FROM order_items WHERE order_id IN (
    SELECT id FROM orders WHERE email LIKE '%@example.com'
);

DELETE FROM orders WHERE email LIKE '%@example.com';

-- Create test orders with various statuses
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
) VALUES 
(
    'John Smith', 
    'john.smith@example.com', 
    '+1-555-0101', 
    '123 Oak Street, Springfield, IL 62701', 
    'pending', 
    1299.99, 
    'cabinet', 
    '{"width": 120, "height": 80, "depth": 60}'::jsonb, 
    '{"primary": "oak", "finish": "natural", "hardware": "soft-close"}'::jsonb, 
    '{"doors": 2, "drawers": 1, "shelves": 2}'::jsonb, 
    'Customer requested soft-close hinges and full-extension drawer slides',
    'medium',
    'pending',
    false,
    NOW() - INTERVAL '3 days'
),
(
    'Sarah Johnson', 
    'sarah.johnson@example.com', 
    '+1-555-0102', 
    '456 Pine Avenue, Madison, WI 53703', 
    'processing', 
    899.99, 
    'bookshelf', 
    '{"width": 100, "height": 200, "depth": 40}'::jsonb, 
    '{"primary": "pine", "finish": "stained", "hardware": "adjustable"}'::jsonb, 
    '{"shelves": 5, "adjustable": true, "backing": "plywood"}'::jsonb, 
    'Five adjustable shelves with plywood backing',
    'high',
    'cutting',
    true,
    NOW() - INTERVAL '2 days'
),
(
    'Michael Brown', 
    'michael.brown@example.com', 
    '+1-555-0103', 
    '789 Maple Drive, Austin, TX 73301', 
    'ready', 
    1599.99, 
    'wardrobe', 
    '{"width": 180, "height": 220, "depth": 60}'::jsonb, 
    '{"primary": "maple", "finish": "clear", "hardware": "sliding"}'::jsonb, 
    '{"doors": 2, "drawers": 1, "hanging_rod": true, "mirror": false}'::jsonb, 
    'Large wardrobe with sliding doors and bottom drawer unit',
    'medium',
    'finishing',
    true,
    NOW() - INTERVAL '5 days'
),
(
    'Emily Davis', 
    'emily.davis@example.com', 
    '+1-555-0104', 
    '321 Cedar Lane, Portland, OR 97201', 
    'shipped', 
    799.99, 
    'desk', 
    '{"width": 140, "height": 75, "depth": 70}'::jsonb, 
    '{"primary": "birch", "finish": "natural", "hardware": "standard"}'::jsonb, 
    '{"drawers": 1, "keyboard_tray": true, "cable_management": true}'::jsonb, 
    'Office desk with keyboard tray and cable management',
    'low',
    'completed',
    true,
    NOW() - INTERVAL '7 days'
),
(
    'Robert Wilson', 
    'robert.wilson@example.com', 
    '+1-555-0105', 
    '654 Birch Court, Denver, CO 80202', 
    'delivered', 
    1199.99, 
    'dining_table', 
    '{"width": 160, "height": 75, "depth": 90}'::jsonb, 
    '{"primary": "walnut", "finish": "oil", "hardware": "none"}'::jsonb, 
    '{"seats": 6, "extension": false, "style": "modern"}'::jsonb, 
    'Solid walnut dining table for 6 people',
    'high',
    'completed',
    true,
    NOW() - INTERVAL '10 days'
),
(
    'Lisa Anderson', 
    'lisa.anderson@example.com', 
    '+1-555-0106', 
    '987 Elm Street, Seattle, WA 98101', 
    'cancelled', 
    549.99, 
    'nightstand', 
    '{"width": 50, "height": 60, "depth": 40}'::jsonb, 
    '{"primary": "cherry", "finish": "stained", "hardware": "standard"}'::jsonb, 
    '{"drawers": 1, "door": 1, "style": "traditional"}'::jsonb, 
    'Traditional nightstand with one drawer and cabinet door',
    'low',
    'cancelled',
    false,
    NOW() - INTERVAL '1 day'
);

-- Create order items for each order
INSERT INTO order_items (order_id, description, price, quantity)
SELECT 
    o.id,
    item.description,
    item.price,
    item.quantity
FROM orders o
CROSS JOIN (
    VALUES 
    ('john.smith@example.com', 'Cabinet body', 899.99, 1),
    ('john.smith@example.com', 'Cabinet doors', 300.00, 1),
    ('john.smith@example.com', 'Drawer assembly', 100.00, 1),
    ('sarah.johnson@example.com', 'Bookshelf frame', 699.99, 1),
    ('sarah.johnson@example.com', 'Adjustable shelves', 200.00, 1),
    ('michael.brown@example.com', 'Wardrobe frame', 999.99, 1),
    ('michael.brown@example.com', 'Sliding doors', 500.00, 1),
    ('michael.brown@example.com', 'Drawer unit', 100.00, 1),
    ('emily.davis@example.com', 'Desk top', 499.99, 1),
    ('emily.davis@example.com', 'Desk frame', 200.00, 1),
    ('emily.davis@example.com', 'Drawer unit', 100.00, 1),
    ('robert.wilson@example.com', 'Table top', 899.99, 1),
    ('robert.wilson@example.com', 'Table legs', 300.00, 1),
    ('lisa.anderson@example.com', 'Nightstand body', 399.99, 1),
    ('lisa.anderson@example.com', 'Drawer and door', 150.00, 1)
) AS item(customer_email, description, price, quantity)
WHERE o.email = item.customer_email;

-- Create comprehensive order timeline events
INSERT INTO order_timeline (order_id, status, details, created_at)
SELECT 
    o.id,
    timeline.status,
    timeline.details,
    timeline.event_time
FROM orders o
CROSS JOIN (
    VALUES 
    -- John Smith's cabinet (pending)
    ('john.smith@example.com', 'pending', 'Order received and awaiting review', NOW() - INTERVAL '3 days'),
    
    -- Sarah Johnson's bookshelf (processing)
    ('sarah.johnson@example.com', 'pending', 'Order received and awaiting review', NOW() - INTERVAL '2 days 12 hours'),
    ('sarah.johnson@example.com', 'approved', 'Order approved and ready for production', NOW() - INTERVAL '2 days 6 hours'),
    ('sarah.johnson@example.com', 'processing', 'Production started - cutting phase', NOW() - INTERVAL '2 days'),
    
    -- Michael Brown's wardrobe (ready)
    ('michael.brown@example.com', 'pending', 'Order received and awaiting review', NOW() - INTERVAL '5 days'),
    ('michael.brown@example.com', 'approved', 'Order approved and ready for production', NOW() - INTERVAL '4 days 18 hours'),
    ('michael.brown@example.com', 'processing', 'Production started - cutting phase', NOW() - INTERVAL '4 days 12 hours'),
    ('michael.brown@example.com', 'assembly', 'Assembly phase completed', NOW() - INTERVAL '2 days 6 hours'),
    ('michael.brown@example.com', 'finishing', 'Finishing and quality control', NOW() - INTERVAL '1 day 12 hours'),
    ('michael.brown@example.com', 'ready', 'Order ready for pickup/delivery', NOW() - INTERVAL '6 hours'),
    
    -- Emily Davis's desk (shipped)
    ('emily.davis@example.com', 'pending', 'Order received and awaiting review', NOW() - INTERVAL '7 days'),
    ('emily.davis@example.com', 'approved', 'Order approved and ready for production', NOW() - INTERVAL '6 days 18 hours'),
    ('emily.davis@example.com', 'processing', 'Production started - cutting phase', NOW() - INTERVAL '6 days 12 hours'),
    ('emily.davis@example.com', 'assembly', 'Assembly phase completed', NOW() - INTERVAL '4 days 6 hours'),
    ('emily.davis@example.com', 'finishing', 'Finishing and quality control', NOW() - INTERVAL '3 days 12 hours'),
    ('emily.davis@example.com', 'ready', 'Order ready for pickup/delivery', NOW() - INTERVAL '2 days 6 hours'),
    ('emily.davis@example.com', 'shipped', 'Order shipped via UPS - Tracking: 1Z999AA1234567890', NOW() - INTERVAL '1 day'),
    
    -- Robert Wilson's dining table (delivered)
    ('robert.wilson@example.com', 'pending', 'Order received and awaiting review', NOW() - INTERVAL '10 days'),
    ('robert.wilson@example.com', 'approved', 'Order approved and ready for production', NOW() - INTERVAL '9 days 18 hours'),
    ('robert.wilson@example.com', 'processing', 'Production started - cutting phase', NOW() - INTERVAL '9 days 12 hours'),
    ('robert.wilson@example.com', 'assembly', 'Assembly phase completed', NOW() - INTERVAL '7 days 6 hours'),
    ('robert.wilson@example.com', 'finishing', 'Finishing and quality control', NOW() - INTERVAL '6 days 12 hours'),
    ('robert.wilson@example.com', 'ready', 'Order ready for pickup/delivery', NOW() - INTERVAL '5 days 6 hours'),
    ('robert.wilson@example.com', 'shipped', 'Order shipped via FedEx - Tracking: 7712345678901234', NOW() - INTERVAL '4 days'),
    ('robert.wilson@example.com', 'delivered', 'Order delivered successfully', NOW() - INTERVAL '2 days'),
    
    -- Lisa Anderson's nightstand (cancelled)
    ('lisa.anderson@example.com', 'pending', 'Order received and awaiting review', NOW() - INTERVAL '1 day 12 hours'),
    ('lisa.anderson@example.com', 'cancelled', 'Order cancelled at customer request', NOW() - INTERVAL '1 day')
) AS timeline(customer_email, status, details, event_time)
WHERE o.email = timeline.customer_email;

-- Show comprehensive summary of created test data
SELECT '=== TEST DATA CREATION SUMMARY ===' AS summary;

SELECT 
    'Total Orders Created' AS metric,
    COUNT(*) AS value
FROM orders 
WHERE email LIKE '%@example.com';

SELECT 
    'Total Order Items Created' AS metric,
    COUNT(*) AS value
FROM order_items oi
JOIN orders o ON oi.order_id = o.id
WHERE o.email LIKE '%@example.com';

SELECT 
    'Total Timeline Events Created' AS metric,
    COUNT(*) AS value
FROM order_timeline ot
JOIN orders o ON ot.order_id = o.id
WHERE o.email LIKE '%@example.com';

-- Show orders breakdown by status
SELECT '=== ORDERS BY STATUS ===' AS breakdown;

SELECT 
    status,
    COUNT(*) AS order_count,
    ROUND(SUM(total), 2) AS total_value,
    ROUND(AVG(total), 2) AS avg_value
FROM orders 
WHERE email LIKE '%@example.com'
GROUP BY status
ORDER BY order_count DESC;

-- Show recent timeline activity
SELECT '=== RECENT TIMELINE ACTIVITY ===' AS activity;

SELECT 
    o.customer_name,
    o.furniture_type,
    ot.status,
    ot.details,
    ot.created_at
FROM order_timeline ot
JOIN orders o ON ot.order_id = o.id
WHERE o.email LIKE '%@example.com'
ORDER BY ot.created_at DESC
LIMIT 10;

-- Show order items summary
SELECT '=== ORDER ITEMS SUMMARY ===' AS items_summary;

SELECT 
    o.customer_name,
    o.furniture_type,
    COUNT(oi.id) AS item_count,
    SUM(oi.price * oi.quantity) AS items_total
FROM orders o
JOIN order_items oi ON o.id = oi.order_id
WHERE o.email LIKE '%@example.com'
GROUP BY o.id, o.customer_name, o.furniture_type
ORDER BY items_total DESC;

SELECT '✅ TEST DATA CREATION COMPLETED SUCCESSFULLY' AS result;
