-- Test Orders Flow Script (Fixed)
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

-- 3. Create test orders directly (without auth.users dependency)
-- First, clean up any previous test orders
DELETE FROM order_timeline WHERE order_id LIKE 'test-%';
DELETE FROM order_items WHERE order_id LIKE 'test-%';
DELETE FROM orders WHERE id LIKE 'test-%';

-- 4. Create test orders with different statuses
INSERT INTO orders (
    id, 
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
-- Pending order
(
    'test-order-001', 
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
-- Processing order
(
    'test-order-002', 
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
-- Ready order
(
    'test-order-003', 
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
-- Shipped order
(
    'test-order-004', 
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
-- Delivered order
(
    'test-order-005', 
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
-- Cancelled order
(
    'test-order-006', 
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
        INSERT INTO order_items (
            order_id, 
            description, 
            quantity, 
            unit_price, 
            total_price, 
            material_type, 
            dimensions, 
            notes
        ) VALUES
        -- Items for pending order
        (
            'test-order-001',
            'Cabinet body',
            1,
            899.99,
            899.99,
            'oak',
            '120W x 80H x 60D cm',
            'Main cabinet structure'
        ),
        (
            'test-order-001',
            'Cabinet doors',
            2,
            150.00,
            300.00,
            'oak',
            '60W x 80H x 2D cm',
            'Swing doors with soft-close hinges'
        ),
        (
            'test-order-001',
            'Drawer set',
            1,
            100.00,
            100.00,
            'oak',
            '60W x 15H x 55D cm',
            'Full-extension drawer slides'
        ),
        -- Items for processing order
        (
            'test-order-002',
            'Bookshelf frame',
            1,
            699.99,
            699.99,
            'pine',
            '100W x 200H x 40D cm',
            'Main bookshelf structure'
        ),
        (
            'test-order-002',
            'Adjustable shelves',
            5,
            40.00,
            200.00,
            'pine',
            '98W x 2H x 38D cm',
            'Adjustable height shelves'
        ),
        -- Items for ready order
        (
            'test-order-003',
            'Wardrobe frame',
            1,
            999.99,
            999.99,
            'maple',
            '180W x 220H x 60D cm',
            'Main wardrobe structure'
        ),
        (
            'test-order-003',
            'Wardrobe doors',
            2,
            250.00,
            500.00,
            'maple',
            '90W x 220H x 2D cm',
            'Sliding doors with soft-close'
        ),
        (
            'test-order-003',
            'Drawer set',
            1,
            100.00,
            100.00,
            'maple',
            '90W x 20H x 55D cm',
            'Bottom drawer unit'
        ),
        -- Items for shipped order
        (
            'test-order-004',
            'Desk top',
            1,
            499.99,
            499.99,
            'birch',
            '140W x 3H x 70D cm',
            'Main desk surface'
        ),
        (
            'test-order-004',
            'Desk frame',
            1,
            200.00,
            200.00,
            'birch',
            '140W x 72H x 70D cm',
            'Desk support structure'
        ),
        (
            'test-order-004',
            'Drawer unit',
            1,
            100.00,
            100.00,
            'birch',
            '40W x 50H x 60D cm',
            'Side drawer unit'
        ),
        -- Items for delivered order
        (
            'test-order-005',
            'Table top',
            1,
            899.99,
            899.99,
            'walnut',
            '160W x 4H x 90D cm',
            'Solid walnut table top'
        ),
        (
            'test-order-005',
            'Table legs',
            4,
            75.00,
            300.00,
            'walnut',
            '8W x 71H x 8D cm',
            'Tapered table legs'
        ),
        -- Items for cancelled order
        (
            'test-order-006',
            'Nightstand body',
            1,
            399.99,
            399.99,
            'cherry',
            '50W x 60H x 40D cm',
            'Main nightstand structure'
        ),
        (
            'test-order-006',
            'Nightstand door',
            1,
            75.00,
            75.00,
            'cherry',
            '25W x 30H x 2D cm',
            'Cabinet door'
        ),
        (
            'test-order-006',
            'Drawer',
            1,
            75.00,
            75.00,
            'cherry',
            '45W x 12H x 35D cm',
            'Top drawer'
        );
        
        RAISE NOTICE 'Order items created successfully';
    ELSE
        RAISE NOTICE 'Order items table does not exist, skipping item creation';
    END IF;
END $$;

-- 6. Create timeline events for each order (if table exists)
DO $$
BEGIN
    IF EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'order_timeline') THEN
        INSERT INTO order_timeline (
            order_id,
            status,
            details,
            created_at
        ) VALUES
        -- Timeline for pending order
        (
            'test-order-001',
            'created',
            'Order placed by customer',
            NOW() - INTERVAL '3 days'
        ),
        (
            'test-order-001',
            'pending',
            'Order confirmed and payment received',
            NOW() - INTERVAL '3 days' + INTERVAL '1 hour'
        ),
        -- Timeline for processing order
        (
            'test-order-002',
            'created',
            'Order placed by customer',
            NOW() - INTERVAL '5 days'
        ),
        (
            'test-order-002',
            'pending',
            'Order confirmed and payment received',
            NOW() - INTERVAL '5 days' + INTERVAL '2 hours'
        ),
        (
            'test-order-002',
            'processing',
            'Order sent to production',
            NOW() - INTERVAL '4 days'
        ),
        -- Timeline for ready order
        (
            'test-order-003',
            'created',
            'Order placed by customer',
            NOW() - INTERVAL '10 days'
        ),
        (
            'test-order-003',
            'pending',
            'Order confirmed and payment received',
            NOW() - INTERVAL '10 days' + INTERVAL '3 hours'
        ),
        (
            'test-order-003',
            'processing',
            'Order sent to production',
            NOW() - INTERVAL '8 days'
        ),
        (
            'test-order-003',
            'in_progress',
            'Production started',
            NOW() - INTERVAL '7 days'
        ),
        (
            'test-order-003',
            'ready',
            'Production completed, ready for shipping',
            NOW() - INTERVAL '2 days'
        ),
        -- Timeline for shipped order
        (
            'test-order-004',
            'created',
            'Order placed by customer',
            NOW() - INTERVAL '15 days'
        ),
        (
            'test-order-004',
            'pending',
            'Order confirmed and payment received',
            NOW() - INTERVAL '15 days' + INTERVAL '2 hours'
        ),
        (
            'test-order-004',
            'processing',
            'Order sent to production',
            NOW() - INTERVAL '12 days'
        ),
        (
            'test-order-004',
            'in_progress',
            'Production started',
            NOW() - INTERVAL '10 days'
        ),
        (
            'test-order-004',
            'ready',
            'Production completed, ready for shipping',
            NOW() - INTERVAL '3 days'
        ),
        (
            'test-order-004',
            'shipped',
            'Order shipped to customer',
            NOW() - INTERVAL '1 day'
        ),
        -- Timeline for delivered order
        (
            'test-order-005',
            'created',
            'Order placed by customer',
            NOW() - INTERVAL '20 days'
        ),
        (
            'test-order-005',
            'pending',
            'Order confirmed and payment received',
            NOW() - INTERVAL '20 days' + INTERVAL '1 hour'
        ),
        (
            'test-order-005',
            'processing',
            'Order sent to production',
            NOW() - INTERVAL '18 days'
        ),
        (
            'test-order-005',
            'in_progress',
            'Production started',
            NOW() - INTERVAL '15 days'
        ),
        (
            'test-order-005',
            'ready',
            'Production completed, ready for shipping',
            NOW() - INTERVAL '8 days'
        ),
        (
            'test-order-005',
            'shipped',
            'Order shipped to customer',
            NOW() - INTERVAL '6 days'
        ),
        (
            'test-order-005',
            'delivered',
            'Order delivered to customer',
            NOW() - INTERVAL '5 days'
        ),
        -- Timeline for cancelled order
        (
            'test-order-006',
            'created',
            'Order placed by customer',
            NOW() - INTERVAL '7 days'
        ),
        (
            'test-order-006',
            'pending',
            'Order confirmed and payment received',
            NOW() - INTERVAL '7 days' + INTERVAL '30 minutes'
        ),
        (
            'test-order-006',
            'cancelled',
            'Order cancelled by customer request',
            NOW() - INTERVAL '6 days'
        );
        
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
    status,
    total,
    furniture_type,
    created_at::date as order_date
FROM orders 
WHERE id LIKE 'test-%'
ORDER BY created_at;

-- 8. Show order items if table exists
DO $$
BEGIN
    IF EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'order_items') THEN
        RAISE NOTICE 'Order Items Summary:';
        PERFORM * FROM (
            SELECT 
                order_id,
                description,
                quantity,
                total_price,
                material_type
            FROM order_items 
            WHERE order_id LIKE 'test-%'
            ORDER BY order_id, description
        ) AS items;
    END IF;
END $$;

-- 9. Show timeline if table exists
DO $$
BEGIN
    IF EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'order_timeline') THEN
        RAISE NOTICE 'Order Timeline Summary:';
        PERFORM * FROM (
            SELECT 
                order_id,
                status,
                details,
                created_at::timestamp(0) as event_time
            FROM order_timeline 
            WHERE order_id LIKE 'test-%'
            ORDER BY order_id, created_at
        ) AS timeline;
    END IF;
END $$;

-- 10. Show status distribution
SELECT 'Status Distribution:' AS section;
SELECT 
    status,
    COUNT(*) as count,
    ROUND(AVG(total), 2) as avg_total
FROM orders 
WHERE id LIKE 'test-%'
GROUP BY status
ORDER BY count DESC;

RAISE NOTICE 'Test orders flow completed successfully!';
