-- Simple test orders script - just create orders without items first

-- 1. Clean up any previous test orders
DELETE FROM orders WHERE email LIKE '%@example.com';

-- 2. Create basic test orders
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
    '{"width": 120, "height": 80, "depth": 60}'::jsonb, 
    '{"main": "oak", "finish": "natural"}'::jsonb, 
    '{"doors": true, "drawers": true, "shelves": 3}'::jsonb, 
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
    '{"width": 100, "height": 200, "depth": 40}'::jsonb, 
    '{"main": "pine", "finish": "walnut"}'::jsonb, 
    '{"doors": false, "drawers": false, "shelves": 5}'::jsonb, 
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
    '{"width": 180, "height": 220, "depth": 60}'::jsonb, 
    '{"main": "maple", "finish": "cherry"}'::jsonb, 
    '{"doors": true, "drawers": true, "shelves": 2}'::jsonb, 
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
    '{"width": 140, "height": 75, "depth": 70}'::jsonb, 
    '{"main": "birch", "finish": "natural"}'::jsonb, 
    '{"doors": false, "drawers": true, "shelves": 0}'::jsonb, 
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
    '{"width": 160, "height": 75, "depth": 90}'::jsonb, 
    '{"main": "walnut", "finish": "satin"}'::jsonb, 
    '{"doors": false, "drawers": false, "shelves": 0}'::jsonb, 
    'Solid walnut dining table for 6', 
    NOW() - INTERVAL '20 days', 
    NOW() - INTERVAL '5 days'
);

-- 3. Show the created test orders
SELECT 'Test Orders Created Successfully!' AS message;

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

-- 4. Show status distribution
SELECT 
    status,
    COUNT(*) as count,
    ROUND(AVG(total), 2) as avg_total
FROM orders 
WHERE email LIKE '%@example.com'
GROUP BY status
ORDER BY count DESC;

-- 5. Test updating an order status
UPDATE orders 
SET status = 'in_progress', updated_at = NOW()
WHERE email = 'john.smith@example.com';

SELECT 'Updated John Smith order to in_progress' AS message;

-- 6. Final summary
SELECT 
    COUNT(*) as total_test_orders,
    COUNT(DISTINCT status) as unique_statuses,
    ROUND(SUM(total), 2) as total_value,
    MIN(created_at)::date as earliest_order,
    MAX(updated_at)::date as latest_update
FROM orders 
WHERE email LIKE '%@example.com';
