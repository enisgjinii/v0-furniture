-- Final Orders System Test - Quick verification of all components
SELECT '🚀 FINAL ORDERS SYSTEM TEST' AS test_start;

-- Quick stats overview
SELECT 
    'SYSTEM OVERVIEW' as section,
    COUNT(*) as total_orders,
    COUNT(DISTINCT status) as unique_statuses,
    COUNT(DISTINCT furniture_type) as furniture_types,
    SUM(total) as total_revenue
FROM orders 
WHERE email LIKE '%@example.com';

-- Status breakdown
SELECT 
    'STATUS BREAKDOWN' as section,
    status,
    COUNT(*) as count,
    ROUND(AVG(total), 2) as avg_value
FROM orders 
WHERE email LIKE '%@example.com'
GROUP BY status
ORDER BY count DESC;

-- Recent activity
SELECT 
    'RECENT ACTIVITY' as section,
    o.customer_name,
    o.furniture_type,
    o.status,
    ot.details as latest_activity,
    ot.created_at as activity_time
FROM orders o
JOIN order_timeline ot ON o.id = ot.order_id
WHERE o.email LIKE '%@example.com'
ORDER BY ot.created_at DESC
LIMIT 5;

-- Order completion test
SELECT 
    'ORDER ITEMS TEST' as section,
    COUNT(DISTINCT oi.order_id) as orders_with_items,
    COUNT(oi.id) as total_items,
    SUM(oi.price * oi.quantity) as items_total_value
FROM order_items oi
JOIN orders o ON oi.order_id = o.id
WHERE o.email LIKE '%@example.com';

-- System readiness check
SELECT 
    'SYSTEM READINESS' as section,
    CASE 
        WHEN COUNT(*) > 0 THEN '✅ Orders table populated'
        ELSE '❌ No orders found'
    END as orders_status
FROM orders 
WHERE email LIKE '%@example.com'

UNION ALL

SELECT 
    'SYSTEM READINESS' as section,
    CASE 
        WHEN COUNT(*) > 0 THEN '✅ Order items populated'
        ELSE '❌ No order items found'
    END as items_status
FROM order_items oi
JOIN orders o ON oi.order_id = o.id
WHERE o.email LIKE '%@example.com'

UNION ALL

SELECT 
    'SYSTEM READINESS' as section,
    CASE 
        WHEN COUNT(*) > 0 THEN '✅ Timeline events populated'
        ELSE '❌ No timeline events found'
    END as timeline_status
FROM order_timeline ot
JOIN orders o ON ot.order_id = o.id
WHERE o.email LIKE '%@example.com';

SELECT '🎉 ORDERS SYSTEM IS READY FOR TESTING!' as final_result;
SELECT 'You can now test the orders flow in the application at /admin/orders and /operator/orders' as next_steps;
