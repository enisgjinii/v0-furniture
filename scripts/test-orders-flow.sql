-- Test Orders Flow Script
-- This script tests the complete order flow from creation to delivery

-- 1. First, let's check if the necessary tables exist
DO $$
BEGIN
    IF NOT EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'orders') THEN
        RAISE EXCEPTION 'Orders table does not exist';
    END IF;
    
    IF NOT EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'order_timeline') THEN
        RAISE EXCEPTION 'Order timeline table does not exist';
    END IF;
    
    IF NOT EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'order_items') THEN
        RAISE EXCEPTION 'Order items table does not exist';
    END IF;
END $$;

-- 2. Create test users if they don't exist
INSERT INTO auth.users (id, email, confirmed_at)
SELECT 
    '00000000-0000-0000-0000-000000000001', 
    'test_admin@example.com',
    NOW()
WHERE NOT EXISTS (
    SELECT 1 FROM auth.users WHERE email = 'test_admin@example.com'
)
ON CONFLICT DO NOTHING;

INSERT INTO auth.users (id, email, confirmed_at)
SELECT 
    '00000000-0000-0000-0000-000000000002', 
    'test_operator@example.com',
    NOW()
WHERE NOT EXISTS (
    SELECT 1 FROM auth.users WHERE email = 'test_operator@example.com'
)
ON CONFLICT DO NOTHING;

INSERT INTO auth.users (id, email, confirmed_at)
SELECT 
    '00000000-0000-0000-0000-000000000003', 
    'test_customer@example.com',
    NOW()
WHERE NOT EXISTS (
    SELECT 1 FROM auth.users WHERE email = 'test_customer@example.com'
)
ON CONFLICT DO NOTHING;

-- 3. Assign roles to test users
-- First check if user_roles table exists and has the necessary roles
DO $$
DECLARE
    admin_role_id UUID;
    operator_role_id UUID;
BEGIN
    IF NOT EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'user_roles') THEN
        RAISE EXCEPTION 'User roles table does not exist';
    END IF;
    
    -- Get role IDs
    SELECT id INTO admin_role_id FROM user_roles WHERE name = 'admin';
    SELECT id INTO operator_role_id FROM user_roles WHERE name = 'operator';
    
    IF admin_role_id IS NULL THEN
        RAISE EXCEPTION 'Admin role does not exist';
    END IF;
    
    IF operator_role_id IS NULL THEN
        RAISE EXCEPTION 'Operator role does not exist';
    END IF;
    
    -- Assign admin role
    INSERT INTO user_role_assignments (user_id, role_id)
    SELECT '00000000-0000-0000-0000-000000000001', admin_role_id
    WHERE NOT EXISTS (
        SELECT 1 FROM user_role_assignments 
        WHERE user_id = '00000000-0000-0000-0000-000000000001' AND role_id = admin_role_id
    )
    ON CONFLICT DO NOTHING;
    
    -- Assign operator role
    INSERT INTO user_role_assignments (user_id, role_id)
    SELECT '00000000-0000-0000-0000-000000000002', operator_role_id
    WHERE NOT EXISTS (
        SELECT 1 FROM user_role_assignments 
        WHERE user_id = '00000000-0000-0000-0000-000000000002' AND role_id = operator_role_id
    )
    ON CONFLICT DO NOTHING;
END $$;

-- 4. Create test orders with different statuses
-- First, clean up any previous test orders
DELETE FROM order_timeline WHERE order_id LIKE 'test-%';
DELETE FROM order_items WHERE order_id LIKE 'test-%';
DELETE FROM orders WHERE id LIKE 'test-%';

-- Create test orders
INSERT INTO orders (
    id, 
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
    created_at, 
    updated_at
) VALUES 
-- Pending order
(
    'test-order-pending', 
    '00000000-0000-0000-0000-000000000003', 
    'Test Customer', 
    'test_customer@example.com', 
    '123-456-7890', 
    '123 Test St, Test City', 
    'pending', 
    1299.99, 
    'cabinet', 
    '{"width": 120, "height": 80, "depth": 60}', 
    '{"main": "oak", "finish": "natural"}', 
    '{"doors": true, "drawers": true, "shelves": 3}', 
    'Test pending order', 
    NOW() - INTERVAL '3 days', 
    NOW() - INTERVAL '3 days'
),
-- Processing order
(
    'test-order-processing', 
    '00000000-0000-0000-0000-000000000003', 
    'Test Customer', 
    'test_customer@example.com', 
    '123-456-7890', 
    '123 Test St, Test City', 
    'processing', 
    899.99, 
    'bookshelf', 
    '{"width": 100, "height": 200, "depth": 40}', 
    '{"main": "pine", "finish": "walnut"}', 
    '{"doors": false, "drawers": false, "shelves": 5}', 
    'Test processing order', 
    NOW() - INTERVAL '5 days', 
    NOW() - INTERVAL '4 days'
),
-- Ready order
(
    'test-order-ready', 
    '00000000-0000-0000-0000-000000000003', 
    'Test Customer', 
    'test_customer@example.com', 
    '123-456-7890', 
    '123 Test St, Test City', 
    'ready', 
    1599.99, 
    'wardrobe', 
    '{"width": 180, "height": 220, "depth": 60}', 
    '{"main": "maple", "finish": "cherry"}', 
    '{"doors": true, "drawers": true, "shelves": 2}', 
    'Test ready order', 
    NOW() - INTERVAL '10 days', 
    NOW() - INTERVAL '2 days'
),
-- Shipped order
(
    'test-order-shipped', 
    '00000000-0000-0000-0000-000000000003', 
    'Test Customer', 
    'test_customer@example.com', 
    '123-456-7890', 
    '123 Test St, Test City', 
    'shipped', 
    799.99, 
    'desk', 
    '{"width": 140, "height": 75, "depth": 70}', 
    '{"main": "birch", "finish": "natural"}', 
    '{"doors": false, "drawers": true, "shelves": 0}', 
    'Test shipped order', 
    NOW() - INTERVAL '15 days', 
    NOW() - INTERVAL '1 day'
);

-- 5. Create order items for each order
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
    'test-order-pending',
    'Cabinet body',
    1,
    899.99,
    899.99,
    'oak',
    '120W x 80H x 60D cm',
    'Main cabinet structure'
),
(
    'test-order-pending',
    'Cabinet doors',
    2,
    150.00,
    300.00,
    'oak',
    '60W x 80H x 2D cm',
    'Swing doors with soft-close hinges'
),
(
    'test-order-pending',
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
    'test-order-processing',
    'Bookshelf frame',
    1,
    699.99,
    699.99,
    'pine',
    '100W x 200H x 40D cm',
    'Main bookshelf structure'
),
(
    'test-order-processing',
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
    'test-order-ready',
    'Wardrobe frame',
    1,
    999.99,
    999.99,
    'maple',
    '180W x 220H x 60D cm',
    'Main wardrobe structure'
),
(
    'test-order-ready',
    'Wardrobe doors',
    2,
    250.00,
    500.00,
    'maple',
    '90W x 220H x 2D cm',
    'Sliding doors with soft-close'
),
(
    'test-order-ready',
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
    'test-order-shipped',
    'Desk top',
    1,
    499.99,
    499.99,
    'birch',
    '140W x 3H x 70D cm',
    'Main desk surface'
),
(
    'test-order-shipped',
    'Desk frame',
    1,
    200.00,
    200.00,
    'birch',
    '140W x 72H x 70D cm',
    'Desk support structure'
),
(
    'test-order-shipped',
    'Drawer unit',
    1,
    100.00,
    100.00,
    'birch',
    '40W x 50H x 60D cm',
    'Side drawer unit'
);

-- 6. Create timeline events for each order
INSERT INTO order_timeline (
    order_id,
    status,
    details,
    created_by,
    created_at
) VALUES
-- Timeline for pending order
(
    'test-order-pending',
    'created',
    'Order placed by customer',
    '00000000-0000-0000-0000-000000000003',
    NOW() - INTERVAL '3 days'
),
(
    'test-order-pending',
    'pending',
    'Order confirmed and payment received',
    '00000000-0000-0000-0000-000000000001',
    NOW() - INTERVAL '3 days' + INTERVAL '1 hour'
),
-- Timeline for processing order
(
    'test-order-processing',
    'created',
    'Order placed by customer',
    '00000000-0000-0000-0000-000000000003',
    NOW() - INTERVAL '5 days'
),
(
    'test-order-processing',
    'pending',
    'Order confirmed and payment received',
    '00000000-0000-0000-0000-000000000001',
    NOW() - INTERVAL '5 days' + INTERVAL '2 hours'
),
(
    'test-order-processing',
    'processing',
    'Order sent to production',
    '00000000-0000-0000-0000-000000000001',
    NOW() - INTERVAL '4 days'
),
-- Timeline for ready order
(
    'test-order-ready',
    'created',
    'Order placed by customer',
    '00000000-0000-0000-0000-000000000003',
    NOW() - INTERVAL '10 days'
),
(
    'test-order-ready',
    'pending',
    'Order confirmed and payment received',
    '00000000-0000-0000-0000-000000000001',
    NOW() - INTERVAL '10 days' + INTERVAL '3 hours'
),
(
    'test-order-ready',
    'processing',
    'Order sent to production',
    '00000000-0000-0000-0000-000000000001',
    NOW() - INTERVAL '8 days'
),
(
    'test-order-ready',
    'in_progress',
    'Production started',
    '00000000-0000-0000-0000-000000000002',
    NOW() - INTERVAL '7 days'
),
(
    'test-order-ready',
    'ready',
    'Production completed, ready for shipping',
    '00000000-0000-0000-0000-000000000002',
    NOW() - INTERVAL '2 days'
),
-- Timeline for shipped order
(
    'test-order-shipped',
    'created',
    'Order placed by customer',
    '00000000-0000-0000-0000-000000000003',
    NOW() - INTERVAL '15 days'
),
(
    'test-order-shipped',
    'pending',
    'Order confirmed and payment received',
    '00000000-0000-0000-0000-000000000001',
    NOW() - INTERVAL '15 days' + INTERVAL '2 hours'
),
(
    'test-order-shipped',
    'processing',
    'Order sent to production',
    '00000000-0000-0000-0000-000000000001',
    NOW() - INTERVAL '12 days'
),
(
    'test-order-shipped',
    'in_progress',
    'Production started',
    '00000000-0000-0000-0000-000000000002',
    NOW() - INTERVAL '10 days'
),
(
    'test-order-shipped',
    'ready',
    'Production completed, ready for shipping',
    '00000000-0000-0000-0000-000000000002',
    NOW() - INTERVAL '3 days'
),
(
    'test-order-shipped',
    'shipped',
    'Order shipped to customer',
    '00000000-0000-0000-0000-000000000001',
    NOW() - INTERVAL '1 day'
);

-- 7. Assign the processing order to the test operator
UPDATE orders
SET 
    assigned_to = '00000000-0000-0000-0000-000000000002',
    assignment_date = NOW() - INTERVAL '4 days'
WHERE id = 'test-order-processing';

-- 8. Test order status update function
-- Let's verify the updateOrderStatus function works by updating the pending order to processing
DO $$
DECLARE
    success BOOLEAN;
BEGIN
    -- First check if the function exists
    IF NOT EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'update_order_status') THEN
        RAISE NOTICE 'update_order_status function does not exist, skipping this test';
    ELSE
        -- Call the function if it exists
        SELECT update_order_status('test-order-pending', 'processing', 'Updated by test script')
        INTO success;
        
        IF success THEN
            RAISE NOTICE 'Successfully updated order status';
        ELSE
            RAISE NOTICE 'Failed to update order status';
        END IF;
    END IF;
END $$;

-- 9. Verify the test data
SELECT 'Test orders created:' AS message;
SELECT id, customer_name, status, total, furniture_type FROM orders WHERE id LIKE 'test-%';

SELECT 'Test order items created:' AS message;
SELECT order_id, description, quantity, total_price FROM order_items WHERE order_id LIKE 'test-%';

SELECT 'Test order timeline events created:' AS message;
SELECT order_id, status, details, created_at FROM order_timeline WHERE order_id LIKE 'test-%' ORDER BY created_at;

-- 10. Test order assignment
SELECT 'Order assignment:' AS message;
SELECT id, customer_name, assigned_to, assignment_date FROM orders WHERE id = 'test-order-processing';

-- 11. Test order status update
SELECT 'Order status update:' AS message;
SELECT id, status, updated_at FROM orders WHERE id = 'test-order-pending';
SELECT order_id, status, details FROM order_timeline WHERE order_id = 'test-order-pending' ORDER BY created_at DESC LIMIT 1;
