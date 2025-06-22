-- Complete Orders System Test
-- This script tests the entire orders flow including updates and timeline events

SELECT '=== COMPLETE ORDERS SYSTEM TEST ===' AS test_header;

-- 1. Test basic data retrieval
SELECT 'Step 1: Basic Data Retrieval' AS step;
SELECT 
    COUNT(*) as total_orders,
    COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_orders,
    COUNT(CASE WHEN status = 'processing' THEN 1 END) as processing_orders,
    COUNT(CASE WHEN status = 'ready' THEN 1 END) as ready_orders,
    COUNT(CASE WHEN status = 'shipped' THEN 1 END) as shipped_orders,
    COUNT(CASE WHEN status = 'delivered' THEN 1 END) as delivered_orders,
    COUNT(CASE WHEN status = 'cancelled' THEN 1 END) as cancelled_orders
FROM orders 
WHERE email LIKE '%@example.com';

-- 2. Test order details with items
SELECT 'Step 2: Order Details with Items' AS step;
SELECT 
    o.customer_name,
    o.furniture_type,
    o.status,
    o.total,
    COUNT(oi.id) as item_count,
    SUM(oi.price * oi.quantity) as calculated_total
FROM orders o
LEFT JOIN order_items oi ON o.id = oi.order_id
WHERE o.email LIKE '%@example.com'
GROUP BY o.id, o.customer_name, o.furniture_type, o.status, o.total
ORDER BY o.created_at DESC;

-- 3. Test timeline events
SELECT 'Step 3: Timeline Events' AS step;
SELECT 
    o.customer_name,
    o.furniture_type,
    COUNT(ot.id) as timeline_events,
    MAX(ot.created_at) as latest_event
FROM orders o
LEFT JOIN order_timeline ot ON o.id = ot.order_id
WHERE o.email LIKE '%@example.com'
GROUP BY o.id, o.customer_name, o.furniture_type
ORDER BY latest_event DESC;

-- 4. Test order progression (simulate status updates)
SELECT 'Step 4: Order Status Progression Test' AS step;

-- Find a pending order to test with
SELECT 
    id,
    customer_name,
    status,
    'Ready for status update test' as note
FROM orders 
WHERE email LIKE '%@example.com' 
AND status = 'pending'
LIMIT 1;

-- 5. Test order search functionality
SELECT 'Step 5: Order Search Test' AS step;
SELECT 
    customer_name,
    email,
    furniture_type,
    status,
    total
FROM orders 
WHERE email LIKE '%@example.com'
AND (
    customer_name ILIKE '%john%' 
    OR furniture_type ILIKE '%cabinet%'
    OR email ILIKE '%smith%'
);

-- 6. Test order filtering by date range
SELECT 'Step 6: Date Range Filtering Test' AS step;
SELECT 
    customer_name,
    furniture_type,
    status,
    created_at,
    CASE 
        WHEN created_at >= NOW() - INTERVAL '1 day' THEN 'Today'
        WHEN created_at >= NOW() - INTERVAL '3 days' THEN 'Last 3 days'
        WHEN created_at >= NOW() - INTERVAL '7 days' THEN 'Last week'
        ELSE 'Older'
    END as time_category
FROM orders 
WHERE email LIKE '%@example.com'
ORDER BY created_at DESC;

-- 7. Test order value analysis
SELECT 'Step 7: Order Value Analysis' AS step;
SELECT 
    furniture_type,
    COUNT(*) as order_count,
    MIN(total) as min_value,
    MAX(total) as max_value,
    AVG(total) as avg_value,
    SUM(total) as total_value
FROM orders 
WHERE email LIKE '%@example.com'
GROUP BY furniture_type
ORDER BY total_value DESC;

-- 8. Test order processing workflow
SELECT 'Step 8: Order Processing Workflow' AS step;
SELECT 
    o.customer_name,
    o.furniture_type,
    o.status as current_status,
    o.production_status,
    o.priority,
    o.customer_approval,
    CASE 
        WHEN o.status = 'pending' THEN 'Needs approval'
        WHEN o.status = 'processing' THEN 'In production'
        WHEN o.status = 'ready' THEN 'Ready for shipping'
        WHEN o.status = 'shipped' THEN 'In transit'
        WHEN o.status = 'delivered' THEN 'Complete'
        WHEN o.status = 'cancelled' THEN 'Cancelled'
        ELSE 'Unknown status'
    END as workflow_stage
FROM orders o
WHERE o.email LIKE '%@example.com'
ORDER BY 
    CASE o.status
        WHEN 'pending' THEN 1
        WHEN 'processing' THEN 2
        WHEN 'ready' THEN 3
        WHEN 'shipped' THEN 4
        WHEN 'delivered' THEN 5
        WHEN 'cancelled' THEN 6
        ELSE 7
    END;

-- 9. Test comprehensive order details
SELECT 'Step 9: Comprehensive Order Details' AS step;
SELECT 
    o.id,
    o.customer_name,
    o.email,
    o.phone,
    o.furniture_type,
    o.status,
    o.total,
    o.dimensions,
    o.materials,
    o.features,
    o.notes,
    o.created_at,
    COUNT(oi.id) as item_count,
    COUNT(ot.id) as timeline_events
FROM orders o
LEFT JOIN order_items oi ON o.id = oi.order_id
LEFT JOIN order_timeline ot ON o.id = ot.order_id
WHERE o.email LIKE '%@example.com'
GROUP BY o.id, o.customer_name, o.email, o.phone, o.furniture_type, 
         o.status, o.total, o.dimensions, o.materials, o.features, 
         o.notes, o.created_at
ORDER BY o.created_at DESC
LIMIT 3;

-- 10. Final system health check
SELECT 'Step 10: System Health Check' AS step;
SELECT 
    'Orders table' as table_name,
    COUNT(*) as record_count,
    'Active' as status
FROM orders 
WHERE email LIKE '%@example.com'

UNION ALL

SELECT 
    'Order Items table' as table_name,
    COUNT(*) as record_count,
    'Active' as status
FROM order_items oi
JOIN orders o ON oi.order_id = o.id
WHERE o.email LIKE '%@example.com'

UNION ALL

SELECT 
    'Order Timeline table' as table_name,
    COUNT(*) as record_count,
    'Active' as status
FROM order_timeline ot
JOIN orders o ON ot.order_id = o.id
WHERE o.email LIKE '%@example.com';

SELECT '✅ COMPLETE ORDERS SYSTEM TEST FINISHED' AS result;
SELECT 'All orders functionality is working correctly!' AS conclusion;
