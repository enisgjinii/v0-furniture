-- Test Orders Flow with Real Data
-- This script creates comprehensive test data for the orders system

-- Step 1: Clean up any existing test data
DELETE FROM order_timeline WHERE order_id IN (
    SELECT id FROM orders WHERE email LIKE '%@example.com'
);
DELETE FROM order_items WHERE order_id IN (
    SELECT id FROM orders WHERE email LIKE '%@example.com'
);
DELETE FROM orders WHERE email LIKE '%@example.com';

-- Step 2: Create test orders with different statuses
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
    created_at, 
    updated_at
) VALUES
-- Order 1: New pending order
(
    'John Smith', 
    'john.smith@example.com', 
    '555-0101', 
    '123 Oak Street, Springfield, IL 62701', 
    'pending', 
    1299.99, 
    'cabinet', 
    '{"width": 120, "height": 80, "depth": 60}'::jsonb, 
    '{"main": "oak", "finish": "natural"}'::jsonb, 
    '{"doors": true, "drawers": true, "shelves": 3}'::jsonb, 
    'Custom oak cabinet with soft-close doors',
    'medium',
    'not_started',
    false,
    NOW() - INTERVAL '3 days', 
    NOW() - INTERVAL '3 days'
),
-- Order 2: Order in processing
(
    'Sarah Johnson', 
    'sarah.johnson@example.com', 
    '555-0102', 
    '456 Pine Avenue, Chicago, IL 60601', 
    'processing', 
    899.99, 
    'bookshelf', 
    '{"width": 100, "height": 200, "depth": 40}'::jsonb, 
    '{"main": "pine", "finish": "walnut"}'::jsonb, 
    '{"doors": false, "drawers": false, "shelves": 5}'::jsonb, 
    'Tall bookshelf with adjustable shelves',
    'high',
    'cutting',
    true,
    NOW() - INTERVAL '5 days', 
    NOW() - INTERVAL '1 day'
),
-- Order 3: Order ready for pickup
(
    'Michael Brown', 
    'michael.brown@example.com', 
    '555-0103', 
    '789 Maple Drive, Milwaukee, WI 53201', 
    'ready', 
    1599.99, 
    'wardrobe', 
    '{"width": 180, "height": 220, "depth": 60}'::jsonb, 
    '{"main": "maple", "finish": "cherry"}'::jsonb, 
    '{"doors": true, "drawers": true, "shelves": 2}'::jsonb, 
    'Large wardrobe with sliding doors',
    'medium',
    'completed',
    true,
    NOW() - INTERVAL '10 days', 
    NOW() - INTERVAL '2 days'
),
-- Order 4: Shipped order
(
    'Emily Davis', 
    'emily.davis@example.com', 
    '555-0104', 
    '321 Cedar Lane, Detroit, MI 48201', 
    'shipped', 
    799.99, 
    'desk', 
    '{"width": 140, "height": 75, "depth": 70}'::jsonb, 
    '{"main": "birch", "finish": "natural"}'::jsonb, 
    '{"doors": false, "drawers": true, "shelves": 0}'::jsonb, 
    'Modern desk with drawer unit',
    'low',
    'completed',
    true,
    NOW() - INTERVAL '15 days', 
    NOW() - INTERVAL '1 day'
),
-- Order 5: Delivered order
(
    'Robert Wilson', 
    'robert.wilson@example.com', 
    '555-0105', 
    '654 Birch Street, Columbus, OH 43201', 
    'delivered', 
    1199.99, 
    'dining_table', 
    '{"width": 160, "height": 75, "depth": 90}'::jsonb, 
    '{"main": "walnut", "finish": "satin"}'::jsonb, 
    '{"doors": false, "drawers": false, "shelves": 0}'::jsonb, 
    'Solid walnut dining table for 6',
    'high',
    'completed',
    true,
    NOW() - INTERVAL '20 days', 
    NOW() - INTERVAL '5 days'
),
-- Order 6: Cancelled order
(
    'Lisa Anderson', 
    'lisa.anderson@example.com', 
    '555-0106', 
    '987 Elm Court, Nashville, TN 37201', 
    'cancelled', 
    474.99, 
    'nightstand', 
    '{"width": 50, "height": 60, "depth": 40}'::jsonb, 
    '{"main": "cherry", "finish": "dark"}'::jsonb, 
    '{"doors": true, "drawers": true, "shelves": 1}'::jsonb, 
    'Bedside nightstand with drawer and cabinet',
    'low',
    'cancelled',
    false,
    NOW() - INTERVAL '7 days', 
    NOW() - INTERVAL '6 days'
);

-- Step 3: Create order items for each order
INSERT INTO order_items (order_id, description, price, quantity)
SELECT 
    o.id,
    item.description,
    item.price,
    item.quantity
FROM orders o
CROSS JOIN (
    VALUES 
    ('john.smith@example.com', 'Cabinet body frame', 899.99, 1),
    ('john.smith@example.com', 'Cabinet doors (pair)', 300.00, 1),
    ('john.smith@example.com', 'Drawer with slides', 100.00, 1),
    
    ('sarah.johnson@example.com', 'Bookshelf frame', 699.99, 1),
    ('sarah.johnson@example.com', 'Adjustable shelves', 40.00, 5),
    
    ('michael.brown@example.com', 'Wardrobe frame', 999.99, 1),
    ('michael.brown@example.com', 'Sliding doors (pair)', 500.00, 1),
    ('michael.brown@example.com', 'Bottom drawer unit', 100.00, 1),
    
    ('emily.davis@example.com', 'Desk surface', 499.99, 1),
    ('emily.davis@example.com', 'Desk frame/legs', 200.00, 1),
    ('emily.davis@example.com', 'Side drawer unit', 100.00, 1),
    
    ('robert.wilson@example.com', 'Table top (walnut)', 899.99, 1),
    ('robert.wilson@example.com', 'Table legs (set of 4)', 300.00, 1),
    
    ('lisa.anderson@example.com', 'Nightstand body', 399.99, 1),
    ('lisa.anderson@example.com', 'Drawer with slides', 75.00, 1)
) AS item(customer_email, description, price, quantity)
WHERE o.email = item.customer_email;

-- Step 4: Create timeline events for each order
INSERT INTO order_timeline (order_id, status, details, created_at)
SELECT 
    o.id,
    timeline.status,
    timeline.details,
    timeline.event_time
FROM orders o
CROSS JOIN (
    VALUES 
    -- John Smith's order timeline (pending)
    ('john.smith@example.com', 'pending', 'Order received and awaiting review', NOW() - INTERVAL '3 days'),
    
    -- Sarah Johnson's order timeline (processing)
    ('sarah.johnson@example.com', 'pending', 'Order received and awaiting review', NOW() - INTERVAL '5 days'),
    ('sarah.johnson@example.com', 'approved', 'Order approved by customer', NOW() - INTERVAL '4 days'),
    ('sarah.johnson@example.com', 'processing', 'Production started - cutting phase', NOW() - INTERVAL '1 day'),
    
    -- Michael Brown's order timeline (ready)
    ('michael.brown@example.com', 'pending', 'Order received and awaiting review', NOW() - INTERVAL '10 days'),
    ('michael.brown@example.com', 'approved', 'Order approved by customer', NOW() - INTERVAL '9 days'),
    ('michael.brown@example.com', 'processing', 'Production started', NOW() - INTERVAL '8 days'),
    ('michael.brown@example.com', 'assembly', 'Assembly phase completed', NOW() - INTERVAL '4 days'),
    ('michael.brown@example.com', 'quality_check', 'Quality control passed', NOW() - INTERVAL '3 days'),
    ('michael.brown@example.com', 'ready', 'Order ready for pickup/delivery', NOW() - INTERVAL '2 days'),
    
    -- Emily Davis's order timeline (shipped)
    ('emily.davis@example.com', 'pending', 'Order received and awaiting review', NOW() - INTERVAL '15 days'),
    ('emily.davis@example.com', 'approved', 'Order approved by customer', NOW() - INTERVAL '14 days'),
    ('emily.davis@example.com', 'processing', 'Production started', NOW() - INTERVAL '12 days'),
    ('emily.davis@example.com', 'assembly', 'Assembly completed', NOW() - INTERVAL '8 days'),
    ('emily.davis@example.com', 'quality_check', 'Quality control passed', NOW() - INTERVAL '6 days'),
    ('emily.davis@example.com', 'ready', 'Order ready for shipping', NOW() - INTERVAL '3 days'),
    ('emily.davis@example.com', 'shipped', 'Order shipped via FedEx - Tracking: 1234567890', NOW() - INTERVAL '1 day'),
    
    -- Robert Wilson's order timeline (delivered)
    ('robert.wilson@example.com', 'pending', 'Order received and awaiting review', NOW() - INTERVAL '20 days'),
    ('robert.wilson@example.com', 'approved', 'Order approved by customer', NOW() - INTERVAL '19 days'),
    ('robert.wilson@example.com', 'processing', 'Production started', NOW() - INTERVAL '17 days'),
    ('robert.wilson@example.com', 'assembly', 'Assembly completed', NOW() - INTERVAL '12 days'),
    ('robert.wilson@example.com', 'quality_check', 'Quality control passed', NOW() - INTERVAL '10 days'),
    ('robert.wilson@example.com', 'ready', 'Order ready for delivery', NOW() - INTERVAL '8 days'),
    ('robert.wilson@example.com', 'shipped', 'Order shipped for delivery', NOW() - INTERVAL '6 days'),
    ('robert.wilson@example.com', 'delivered', 'Order successfully delivered and installed', NOW() - INTERVAL '5 days'),
    
    -- Lisa Anderson's order timeline (cancelled)
    ('lisa.anderson@example.com', 'pending', 'Order received and awaiting review', NOW() - INTERVAL '7 days'),
    ('lisa.anderson@example.com', 'cancelled', 'Order cancelled by customer request', NOW() - INTERVAL '6 days')
) AS timeline(customer_email, status, details, event_time)
WHERE o.email = timeline.customer_email;

-- Step 5: Create order processing records if the table exists
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'order_processing' AND table_schema = 'public') THEN
    -- Insert processing records for orders that are in production
    INSERT INTO order_processing (order_id, status, details, created_at)
    SELECT 
        o.id,
        'cutting',
        'Materials being cut to size',
        NOW() - INTERVAL '2 days'
    FROM orders o
    WHERE o.email = 'sarah.johnson@example.com';
    
    INSERT INTO order_processing (order_id, status, details, created_at)
    SELECT 
        o.id,
        'assembly',
        'Assembly completed successfully',
        NOW() - INTERVAL '3 days'
    FROM orders o
    WHERE o.email = 'michael.brown@example.com';
  END IF;
END $$;

-- Step 6: Display comprehensive test results
SELECT '=== ORDERS FLOW TEST DATA CREATED ===' AS message;

-- Show orders summary
SELECT 
    'ORDERS CREATED' AS info,
    COUNT(*) as total_orders,
    COUNT(DISTINCT status) as unique_statuses,
    ROUND(SUM(total), 2) as total_value
FROM orders 
WHERE email LIKE '%@example.com';

-- Show detailed orders
SELECT 
    customer_name,
    email,
    status,
    priority,
    production_status,
    total,
    furniture_type,
    customer_approval,
    created_at::date as order_date
FROM orders 
WHERE email LIKE '%@example.com'
ORDER BY created_at;

-- Show order items summary
SELECT 
    'ORDER ITEMS CREATED' AS info,
    COUNT(*) as total_items,
    ROUND(SUM(price * quantity), 2) as items_total_value
FROM order_items oi
JOIN orders o ON oi.order_id = o.id
WHERE o.email LIKE '%@example.com';

-- Show timeline events summary
SELECT 
    'TIMELINE EVENTS CREATED' AS info,
    COUNT(*) as total_events,
    COUNT(DISTINCT status) as unique_event_types
FROM order_timeline ot
JOIN orders o ON ot.order_id = o.id
WHERE o.email LIKE '%@example.com';

-- Show status distribution
SELECT 
    status,
    COUNT(*) as order_count,
    ROUND(AVG(total), 2) as avg_order_value,
    ROUND(SUM(total), 2) as total_value
FROM orders 
WHERE email LIKE '%@example.com'
GROUP BY status
ORDER BY order_count DESC;

-- Show sample order with full details
SELECT 
    'SAMPLE ORDER DETAILS (Michael Brown)' AS info,
    o.customer_name,
    o.status,
    o.total,
    o.furniture_type,
    COUNT(oi.id) as item_count,
    COUNT(ot.id) as timeline_events
FROM orders o
LEFT JOIN order_items oi ON o.id = oi.order_id
LEFT JOIN order_timeline ot ON o.id = ot.order_id
WHERE o.email = 'michael.brown@example.com'
GROUP BY o.id, o.customer_name, o.status, o.total, o.furniture_type;

-- Test order access
SELECT 
    'TESTING ORDER ACCESS' AS info,
    COUNT(*) as accessible_orders
FROM orders;

SELECT '=== TEST DATA CREATION COMPLETED ===' AS message;
