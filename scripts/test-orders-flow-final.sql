-- Test Orders Flow Script (Final Version)
-- This script tests the complete order flow from creation to delivery

-- 1. First, let's check if the necessary tables exist and their structure
DO $$
BEGIN
    -- Check if orders table exists
    IF NOT EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'orders') THEN
        RAISE EXCEPTION 'Orders table does not exist. Please create it first.';
    END IF;
    
    RAISE NOTICE 'Orders table exists, proceeding with test data creation...';
END $$;

-- 2. Check current orders table structure
SELECT 'Current orders table structure:' AS info;
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns 
WHERE table_schema = 'public' AND table_name = 'orders'
ORDER BY ordinal_position;

-- 3. Clean up any previous test orders by email pattern
-- We'll identify test orders by customer email ending with @example.com
DELETE FROM order_timeline WHERE order_id IN (
    SELECT id FROM orders WHERE email LIKE '%@example.com'
);
DELETE FROM order_items WHERE order_id IN (
    SELECT id FROM orders WHERE email LIKE '%@example.com'
);
DELETE FROM orders WHERE email LIKE '%@example.com';

-- 4. Create test orders with different statuses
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
    created_at, 
    updated_at
) VALUES
-- Order 1: Pending status
(
    'John Smith', 
    'john.smith@example.com', 
    '555-0101', 
    '123 Oak Street, Springfield, IL 62701', 
    'pending', 
    1299.99, 
    'cabinet', 
    '{"width": 120, "height": 80, "depth": 60}', 
    '{"main": "oak", "finish": "natural"}', 
    '{"doors": true, "drawers": true, "shelves": 3}', 
    'Custom oak cabinet with soft-close doors', 
    NOW() - INTERVAL '3 days', 
    NOW() - INTERVAL '3 days'
),
-- Order 2: Processing status
(
    'Sarah Johnson', 
    'sarah.johnson@example.com', 
    '555-0102', 
    '456 Pine Avenue, Chicago, IL 60601', 
    'processing', 
    899.99, 
    'bookshelf', 
    '{"width": 100, "height": 200, "depth": 40}', 
    '{"main": "pine", "finish": "walnut"}', 
    '{"doors": false, "drawers": false, "shelves": 5}', 
    'Tall bookshelf with adjustable shelves', 
    NOW() - INTERVAL '5 days', 
    NOW() - INTERVAL '4 days'
),
-- Order 3: Ready status
(
    'Michael Brown', 
    'michael.brown@example.com', 
    '555-0103', 
    '789 Maple Drive, Milwaukee, WI 53201', 
    'ready', 
    1599.99, 
    'wardrobe', 
    '{"width": 180, "height": 220, "depth": 60}', 
    '{"main": "maple", "finish": "cherry"}', 
    '{"doors": true, "drawers": true, "shelves": 2}', 
    'Large wardrobe with sliding doors', 
    NOW() - INTERVAL '10 days', 
    NOW() - INTERVAL '2 days'
),
-- Order 4: Shipped status
(
    'Emily Davis', 
    'emily.davis@example.com', 
    '555-0104', 
    '321 Cedar Lane, Detroit, MI 48201', 
    'shipped', 
    799.99, 
    'desk', 
    '{"width": 140, "height": 75, "depth": 70}', 
    '{"main": "birch", "finish": "natural"}', 
    '{"doors": false, "drawers": true, "shelves": 0}', 
    'Modern desk with drawer unit', 
    NOW() - INTERVAL '15 days', 
    NOW() - INTERVAL '1 day'
),
-- Order 5: Delivered status
(
    'Robert Wilson', 
    'robert.wilson@example.com', 
    '555-0105', 
    '654 Birch Street, Columbus, OH 43201', 
    'delivered', 
    1199.99, 
    'dining_table', 
    '{"width": 160, "height": 75, "depth": 90}', 
    '{"main": "walnut", "finish": "satin"}', 
    '{"doors": false, "drawers": false, "shelves": 0}', 
    'Solid walnut dining table for 6', 
    NOW() - INTERVAL '20 days', 
    NOW() - INTERVAL '5 days'
),
-- Order 6: Cancelled status
(
    'Lisa Anderson', 
    'lisa.anderson@example.com', 
    '555-0106', 
    '987 Elm Court, Indianapolis, IN 46201', 
    'cancelled', 
    549.99, 
    'nightstand', 
    '{"width": 50, "height": 60, "depth": 40}', 
    '{"main": "cherry", "finish": "natural"}', 
    '{"doors": true, "drawers": true, "shelves": 1}', 
    'Bedside nightstand - cancelled by customer', 
    NOW() - INTERVAL '7 days', 
    NOW() - INTERVAL '6 days'
);

-- 5. Create order items for each order (if table exists)
DO $$
BEGIN
    IF EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'order_items') THEN
        -- Insert order items using the order IDs we just created
        INSERT INTO order_items (
            order_id, 
            description, 
            quantity, 
            unit_price, 
            total_price, 
            material_type, 
            dimensions, 
            notes
        )
        SELECT 
            o.id,
            item.description,
            item.quantity,
            item.unit_price,
            item.total_price,
            item.material_type,
            item.dimensions,
            item.notes
        FROM orders o
        CROSS JOIN (
            VALUES 
            ('john.smith@example.com', 'Cabinet body', 1, 899.99, 899.99, 'oak', '120W x 80H x 60D cm', 'Main cabinet structure'),
            ('john.smith@example.com', 'Cabinet doors', 2, 150.00, 300.00, 'oak', '60W x 80H x 2D cm', 'Swing doors with soft-close hinges'),
            ('john.smith@example.com', 'Drawer set', 1, 100.00, 100.00, 'oak', '60W x 15H x 55D cm', 'Full-extension drawer slides'),
            ('sarah.johnson@example.com', 'Bookshelf frame', 1, 699.99, 699.99, 'pine', '100W x 200H x 40D cm', 'Main bookshelf structure'),
            ('sarah.johnson@example.com', 'Adjustable shelves', 5, 40.00, 200.00, 'pine', '98W x 2H x 38D cm', 'Adjustable height shelves'),
            ('michael.brown@example.com', 'Wardrobe frame', 1, 999.99, 999.99, 'maple', '180W x 220H x 60D cm', 'Main wardrobe structure'),
            ('michael.brown@example.com', 'Wardrobe doors', 2, 250.00, 500.00, 'maple', '90W x 220H x 2D cm', 'Sliding doors with soft-close'),
            ('michael.brown@example.com', 'Drawer set', 1, 100.00, 100.00, 'maple', '90W x 20H x 55D cm', 'Bottom drawer unit'),
            ('emily.davis@example.com', 'Desk top', 1, 499.99, 499.99, 'birch', '140W x 3H x 70D cm', 'Main desk surface'),
            ('emily.davis@example.com', 'Desk frame', 1, 200.00, 200.00, 'birch', '140W x 72H x 70D cm', 'Desk support structure'),
            ('emily.davis@example.com', 'Drawer unit', 1, 100.00, 100.00, 'birch', '40W x 50H x 60D cm', 'Side drawer unit'),
            ('robert.wilson@example.com', 'Table top', 1, 899.99, 899.99, 'walnut', '160W x 4H x 90D cm', 'Solid walnut table top'),
            ('robert.wilson@example.com', 'Table legs', 4, 75.00, 300.00, 'walnut', '8W x 71H x 8D cm', 'Tapered table legs'),
            ('lisa.anderson@example.com', 'Nightstand body', 1, 399.99, 399.99, 'cherry', '50W x 60H x 40D cm', 'Main nightstand structure'),
            ('lisa.anderson@example.com', 'Nightstand door', 1, 75.00, 75.00, 'cherry', '25W x 30H x 2D cm', 'Cabinet door'),
            ('lisa.anderson@example.com', 'Drawer', 1, 75.00, 75.00, 'cherry', '45W x 12H x 35D cm', 'Top drawer')
        ) AS item(customer_email, description, quantity, unit_price, total_price, material_type, dimensions, notes)
        WHERE o.email = item.customer_email;
        
        RAISE NOTICE 'Order items created successfully';
    ELSE
        RAISE NOTICE 'Order items table does not exist, skipping item creation';
    END IF;
END $$;

-- 6. Create timeline events for each order (if table exists)
DO $$
BEGIN
    IF EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'order_timeline') THEN
        -- Insert timeline events
        INSERT INTO order_timeline (
            order_id,
            status,
            details,
            created_at
        )
        SELECT 
            o.id,
            timeline.status,
            timeline.details,
            timeline.event_time
        FROM orders o
        CROSS JOIN (
            VALUES 
            -- Timeline for pending order (John Smith)
            ('john.smith@example.com', 'created', 'Order placed by customer', NOW() - INTERVAL '3 days'),
            ('john.smith@example.com', 'pending', 'Order confirmed and payment received', NOW() - INTERVAL '3 days' + INTERVAL '1 hour'),
            -- Timeline for processing order (Sarah Johnson)
            ('sarah.johnson@example.com', 'created', 'Order placed by customer', NOW() - INTERVAL '5 days'),
            ('sarah.johnson@example.com', 'pending', 'Order confirmed and payment received', NOW() - INTERVAL '5 days' + INTERVAL '2 hours'),
            ('sarah.johnson@example.com', 'processing', 'Order sent to production', NOW() - INTERVAL '4 days'),
            -- Timeline for ready order (Michael Brown)
            ('michael.brown@example.com', 'created', 'Order placed by customer', NOW() - INTERVAL '10 days'),
            ('michael.brown@example.com', 'pending', 'Order confirmed and payment received', NOW() - INTERVAL '10 days' + INTERVAL '3 hours'),
            ('michael.brown@example.com', 'processing', 'Order sent to production', NOW() - INTERVAL '8 days'),
            ('michael.brown@example.com', 'in_progress', 'Production started', NOW() - INTERVAL '7 days'),
            ('michael.brown@example.com', 'ready', 'Production completed, ready for shipping', NOW() - INTERVAL '2 days'),
            -- Timeline for shipped order (Emily Davis)
            ('emily.davis@example.com', 'created', 'Order placed by customer', NOW() - INTERVAL '15 days'),
            ('emily.davis@example.com', 'pending', 'Order confirmed and payment received', NOW() - INTERVAL '15 days' + INTERVAL '2 hours'),
            ('emily.davis@example.com', 'processing', 'Order sent to production', NOW() - INTERVAL '12 days'),
            ('emily.davis@example.com', 'in_progress', 'Production started', NOW() - INTERVAL '10 days'),
            ('emily.davis@example.com', 'ready', 'Production completed, ready for shipping', NOW() - INTERVAL '3 days'),
            ('emily.davis@example.com', 'shipped', 'Order shipped to customer', NOW() - INTERVAL '1 day'),
            -- Timeline for delivered order (Robert Wilson)
            ('robert.wilson@example.com', 'created', 'Order placed by customer', NOW() - INTERVAL '20 days'),
            ('robert.wilson@example.com', 'pending', 'Order confirmed and payment received', NOW() - INTERVAL '20 days' + INTERVAL '1 hour'),
            ('robert.wilson@example.com', 'processing', 'Order sent to production', NOW() - INTERVAL '18 days'),
            ('robert.wilson@example.com', 'in_progress', 'Production started', NOW() - INTERVAL '15 days'),
            ('robert.wilson@example.com', 'ready', 'Production completed, ready for shipping', NOW() - INTERVAL '8 days'),
            ('robert.wilson@example.com', 'shipped', 'Order shipped to customer', NOW() - INTERVAL '6 days'),
            ('robert.wilson@example.com', 'delivered', 'Order delivered to customer', NOW() - INTERVAL '5 days'),
            -- Timeline for cancelled order (Lisa Anderson)
            ('lisa.anderson@example.com', 'created', 'Order placed by customer', NOW() - INTERVAL '7 days'),
            ('lisa.anderson@example.com', 'pending', 'Order confirmed and payment received', NOW() - INTERVAL '7 days' + INTERVAL '30 minutes'),
            ('lisa.anderson@example.com', 'cancelled', 'Order cancelled by customer request', NOW() - INTERVAL '6 days')
        ) AS timeline(customer_email, status, details, event_time)
        WHERE o.email = timeline.customer_email;
        
        RAISE NOTICE 'Order timeline events created successfully';
    ELSE
        RAISE NOTICE 'Order timeline table does not exist, skipping timeline creation';
    END IF;
END $$;

-- 7. Display the test results
SELECT '=== TEST ORDERS CREATED ===' AS message;

SELECT 'Orders Summary:' AS section;
SELECT 
    id,
    customer_name,
    email,
    status,
    total,
    furniture_type,
    created_at::date as order_date
FROM orders 
WHERE email LIKE '%@example.com'
ORDER BY created_at;

-- 8. Show order items if table exists
DO $$
BEGIN
    IF EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'order_items') THEN
        -- Show order items summary
        RAISE NOTICE 'Displaying order items...';
    END IF;
END $$;

SELECT 'Order Items Summary:' AS section;
SELECT 
    oi.order_id,
    o.customer_name,
    oi.description,
    oi.quantity,
    oi.total_price,
    oi.material_type
FROM order_items oi
JOIN orders o ON oi.order_id = o.id
WHERE o.email LIKE '%@example.com'
ORDER BY o.customer_name, oi.description;

-- 9. Show timeline if table exists
SELECT 'Order Timeline Summary:' AS section;
SELECT 
    ot.order_id,
    o.customer_name,
    ot.status,
    ot.details,
    ot.created_at::timestamp(0) as event_time
FROM order_timeline ot
JOIN orders o ON ot.order_id = o.id
WHERE o.email LIKE '%@example.com'
ORDER BY o.customer_name, ot.created_at;

-- 10. Show status distribution
SELECT 'Status Distribution:' AS section;
SELECT 
    status,
    COUNT(*) as count,
    ROUND(AVG(total), 2) as avg_total,
    STRING_AGG(customer_name, ', ') as customers
FROM orders 
WHERE email LIKE '%@example.com'
GROUP BY status
ORDER BY count DESC;

-- 11. Show order progression timeline
SELECT 'Order Progression Timeline:' AS section;
SELECT 
    o.customer_name,
    o.status as current_status,
    COUNT(ot.id) as timeline_events,
    MIN(ot.created_at)::date as first_event,
    MAX(ot.created_at)::date as last_event,
    CASE 
        WHEN MIN(ot.created_at) IS NOT NULL AND MAX(ot.created_at) IS NOT NULL 
        THEN EXTRACT(days FROM (MAX(ot.created_at) - MIN(ot.created_at)))
        ELSE 0
    END as days_in_process
FROM orders o
LEFT JOIN order_timeline ot ON o.id = ot.order_id
WHERE o.email LIKE '%@example.com'
GROUP BY o.id, o.customer_name, o.status
ORDER BY first_event;

-- 12. Test order status updates
SELECT 'Testing Order Status Updates:' AS section;

-- Update one order status to test the functionality
UPDATE orders 
SET status = 'in_progress', updated_at = NOW()
WHERE email = 'john.smith@example.com';

-- Add a timeline event for the status change
INSERT INTO order_timeline (order_id, status, details, created_at)
SELECT id, 'in_progress', 'Production started - automated test update', NOW()
FROM orders 
WHERE email = 'john.smith@example.com';

-- Show the updated order
SELECT 
    customer_name,
    status,
    updated_at::timestamp(0) as last_updated
FROM orders 
WHERE email = 'john.smith@example.com';

RAISE NOTICE 'Test orders flow completed successfully!';
RAISE NOTICE 'Created 6 test orders with different statuses: pending, processing, ready, shipped, delivered, cancelled';
RAISE NOTICE 'You can now test the order management functionality in your application.';
RAISE NOTICE 'Test orders can be identified by email addresses ending with @example.com';
