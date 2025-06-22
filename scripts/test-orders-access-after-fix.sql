-- Test orders access after RLS fix
SELECT 'TESTING ORDERS ACCESS AFTER RLS FIX' as test_section;

-- Test basic orders query
SELECT 
    'ORDERS TABLE ACCESS' as test_name,
    COUNT(*) as total_orders,
    COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_orders,
    COUNT(CASE WHEN status = 'approved' THEN 1 END) as approved_orders
FROM orders;

-- Test the exact query that the application uses
SELECT 
    'APPLICATION QUERY TEST' as test_name,
    id, 
    customer_name, 
    email, 
    phone, 
    status, 
    total, 
    created_at, 
    updated_at, 
    furniture_type, 
    dimensions, 
    materials, 
    address, 
    notes, 
    priority, 
    production_status, 
    assigned_to
FROM orders 
ORDER BY created_at DESC 
LIMIT 3;

-- Test order items access
SELECT 
    'ORDER ITEMS ACCESS' as test_name,
    COUNT(*) as total_items
FROM order_items;

-- Test order timeline access
SELECT 
    'ORDER TIMELINE ACCESS' as test_name,
    COUNT(*) as total_events
FROM order_timeline;

SELECT '✅ ORDERS ACCESS VERIFICATION COMPLETED' as result;
