-- Verify Orders Access and RLS Policies
-- This script tests if the orders data is accessible through the application

SELECT '=== ORDERS ACCESS VERIFICATION ===' AS verification;

-- Test basic orders access
SELECT 'Basic Orders Query Test' AS test_name;
SELECT 
    id,
    customer_name,
    email,
    status,
    total,
    furniture_type,
    created_at
FROM orders 
WHERE email LIKE '%@example.com'
ORDER BY created_at DESC
LIMIT 5;

-- Test order items access
SELECT 'Order Items Query Test' AS test_name;
SELECT 
    oi.id,
    o.customer_name,
    oi.description,
    oi.price,
    oi.quantity
FROM order_items oi
JOIN orders o ON oi.order_id = o.id
WHERE o.email LIKE '%@example.com'
LIMIT 5;

-- Test order timeline access
SELECT 'Order Timeline Query Test' AS test_name;
SELECT 
    ot.id,
    o.customer_name,
    ot.status,
    ot.details,
    ot.created_at
FROM order_timeline ot
JOIN orders o ON ot.order_id = o.id
WHERE o.email LIKE '%@example.com'
ORDER BY ot.created_at DESC
LIMIT 5;

-- Test order statistics
SELECT 'Order Statistics Test' AS test_name;
SELECT 
    status,
    COUNT(*) as count,
    SUM(total) as total_value
FROM orders 
WHERE email LIKE '%@example.com'
GROUP BY status;

-- Test current user context (this will show the current user making the query)
SELECT 'Current User Context' AS test_name;
SELECT 
    current_user as database_user,
    session_user as session_user;

-- Test if we can access auth.users (this tests if RLS allows admin access)
SELECT 'Auth Users Access Test' AS test_name;
SELECT COUNT(*) as total_users FROM auth.users;

SELECT '✅ ORDERS ACCESS VERIFICATION COMPLETED' AS result;
