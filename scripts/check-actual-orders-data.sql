-- Check actual orders data in the database
SELECT 'CURRENT ORDERS IN DATABASE' as section;

-- Check all orders without any filters
SELECT 
    id,
    customer_name,
    email,
    status,
    total,
    furniture_type,
    created_at::date as order_date
FROM orders 
ORDER BY created_at DESC;

-- Count total orders
SELECT 
    'ORDERS SUMMARY' as section,
    COUNT(*) as total_orders,
    COUNT(DISTINCT status) as unique_statuses,
    COUNT(DISTINCT email) as unique_customers
FROM orders;

-- Check order items
SELECT 
    'ORDER ITEMS SUMMARY' as section,
    COUNT(*) as total_items,
    COUNT(DISTINCT order_id) as orders_with_items
FROM order_items;

-- Check order timeline
SELECT 
    'ORDER TIMELINE SUMMARY' as section,
    COUNT(*) as total_events,
    COUNT(DISTINCT order_id) as orders_with_timeline
FROM order_timeline;

-- Check if there are any RLS issues by testing direct access
SELECT 
    'RLS TEST' as section,
    CASE 
        WHEN COUNT(*) > 0 THEN 'Orders table accessible'
        ELSE 'Orders table not accessible'
    END as access_status
FROM orders;

-- Show recent orders with full details
SELECT 
    'RECENT ORDERS DETAILS' as section,
    o.customer_name,
    o.email,
    o.status,
    o.total,
    o.furniture_type,
    COUNT(oi.id) as item_count,
    COUNT(ot.id) as timeline_events
FROM orders o
LEFT JOIN order_items oi ON o.id = oi.order_id
LEFT JOIN order_timeline ot ON o.id = ot.order_id
GROUP BY o.id, o.customer_name, o.email, o.status, o.total, o.furniture_type
ORDER BY o.created_at DESC
LIMIT 10;
