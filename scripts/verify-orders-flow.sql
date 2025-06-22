-- Verify Orders Flow Test
-- This script tests all aspects of the orders system

-- Step 1: Test basic orders access
SELECT '=== TESTING ORDERS SYSTEM ===' AS test_section;

-- Check if we can access orders
SELECT 
    'ORDERS ACCESS TEST' AS test_name,
    COUNT(*) as total_orders,
    COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_orders,
    COUNT(CASE WHEN status = 'processing' THEN 1 END) as processing_orders,
    COUNT(CASE WHEN status = 'ready' THEN 1 END) as ready_orders,
    COUNT(CASE WHEN status = 'shipped' THEN 1 END) as shipped_orders,
    COUNT(CASE WHEN status = 'delivered' THEN 1 END) as delivered_orders,
    COUNT(CASE WHEN status = 'cancelled' THEN 1 END) as cancelled_orders
FROM orders;

-- Step 2: Test order items access
SELECT 
    'ORDER ITEMS ACCESS TEST' AS test_name,
    COUNT(*) as total_items,
    ROUND(SUM(price * quantity), 2) as total_value,
    ROUND(AVG(price), 2) as avg_item_price
FROM order_items;

-- Step 3: Test order timeline access
SELECT 
    'ORDER TIMELINE ACCESS TEST' AS test_name,
    COUNT(*) as total_events,
    COUNT(DISTINCT status) as unique_statuses,
    COUNT(DISTINCT order_id) as orders_with_timeline
FROM order_timeline;

-- Step 4: Test order details with joins
SELECT 
    'ORDER DETAILS JOIN TEST' AS test_name,
    o.customer_name,
    o.status,
    o.total,
    COUNT(DISTINCT oi.id) as item_count,
    COUNT(DISTINCT ot.id) as timeline_events,
    ROUND(SUM(oi.price * oi.quantity), 2) as calculated_total
FROM orders o
LEFT JOIN order_items oi ON o.id = oi.order_id
LEFT JOIN order_timeline ot ON o.id = ot.order_id
WHERE o.email LIKE '%@example.com'
GROUP BY o.id, o.customer_name, o.status, o.total
ORDER BY o.created_at
LIMIT 3;

-- Step 5: Test order status progression
SELECT 
    'ORDER STATUS PROGRESSION TEST' AS test_name,
    o.customer_name,
    o.status as current_status,
    ot.status as timeline_status,
    ot.details,
    ot.created_at
FROM orders o
JOIN order_timeline ot ON o.id = ot.order_id
WHERE o.email = 'sarah.johnson@example.com'
ORDER BY ot.created_at;

-- Step 6: Test order statistics
SELECT 
    'ORDER STATISTICS TEST' AS test_name,
    status,
    COUNT(*) as order_count,
    ROUND(AVG(total), 2) as avg_value,
    ROUND(SUM(total), 2) as total_value,
    MIN(created_at)::date as earliest_order,
    MAX(created_at)::date as latest_order
FROM orders
WHERE email LIKE '%@example.com'
GROUP BY status
ORDER BY order_count DESC;

-- Step 7: Test order processing (if table exists)
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'order_processing' AND table_schema = 'public') THEN
    RAISE NOTICE 'ORDER PROCESSING TABLE EXISTS - Testing access...';
    
    -- This will be executed if the table exists
    PERFORM COUNT(*) FROM order_processing;
    
    RAISE NOTICE 'Order processing access successful';
  ELSE
    RAISE NOTICE 'ORDER PROCESSING TABLE DOES NOT EXIST - Skipping test';
  END IF;
END $$;

-- Step 8: Test order search functionality
SELECT 
    'ORDER SEARCH TEST' AS test_name,
    customer_name,
    email,
    furniture_type,
    status
FROM orders
WHERE 
    customer_name ILIKE '%john%' OR
    email ILIKE '%john%' OR
    furniture_type ILIKE '%cabinet%'
ORDER BY customer_name;

-- Step 9: Test order filtering by date range
SELECT 
    'ORDER DATE FILTERING TEST' AS test_name,
    COUNT(*) as orders_last_week,
    ROUND(SUM(total), 2) as total_value_last_week
FROM orders
WHERE created_at >= NOW() - INTERVAL '7 days'
AND email LIKE '%@example.com';

-- Step 10: Test order timeline for specific order
SELECT 
    'DETAILED TIMELINE TEST' AS test_name,
    o.customer_name,
    ot.status,
    ot.details,
    ot.created_at,
    EXTRACT(EPOCH FROM (ot.created_at - LAG(ot.created_at) OVER (ORDER BY ot.created_at))) / 3600 as hours_since_previous
FROM orders o
JOIN order_timeline ot ON o.id = ot.order_id
WHERE o.email = 'michael.brown@example.com'
ORDER BY ot.created_at;

-- Step 11: Test order completion metrics
SELECT 
    'ORDER COMPLETION METRICS' AS test_name,
    COUNT(CASE WHEN status IN ('delivered', 'shipped') THEN 1 END) as completed_orders,
    COUNT(CASE WHEN status IN ('pending', 'processing') THEN 1 END) as active_orders,
    COUNT(CASE WHEN status = 'cancelled' THEN 1 END) as cancelled_orders,
    ROUND(
        COUNT(CASE WHEN status IN ('delivered', 'shipped') THEN 1 END) * 100.0 / 
        NULLIF(COUNT(*), 0), 2
    ) as completion_rate_percent
FROM orders
WHERE email LIKE '%@example.com';

-- Step 12: Test order value analysis
SELECT 
    'ORDER VALUE ANALYSIS' AS test_name,
    furniture_type,
    COUNT(*) as order_count,
    ROUND(AVG(total), 2) as avg_value,
    ROUND(MIN(total), 2) as min_value,
    ROUND(MAX(total), 2) as max_value,
    ROUND(SUM(total), 2) as total_value
FROM orders
WHERE email LIKE '%@example.com'
GROUP BY furniture_type
ORDER BY total_value DESC;

-- Final summary
SELECT '=== ORDERS FLOW TEST COMPLETED SUCCESSFULLY ===' AS test_result;

-- Show current user context for debugging
SELECT 
    'CURRENT USER CONTEXT' AS info,
    current_user as database_user,
    session_user as session_user,
    current_setting('role') as current_role;

-- Test if we can access auth.users (for debugging RLS)
SELECT 
    'AUTH USERS ACCESS TEST' AS info,
    COUNT(*) as total_users
FROM auth.users;
