-- Check Current Orders Status and Structure
-- This script will examine the current state of all orders-related data

SELECT '=== CURRENT ORDERS OVERVIEW ===' AS section;

-- Check total orders count
SELECT 
    'ORDERS COUNT' as info,
    COUNT(*) as total_orders,
    COUNT(CASE WHEN email LIKE '%@example.com' THEN 1 END) as example_orders,
    COUNT(CASE WHEN email LIKE '%@testuser.com' THEN 1 END) as testuser_orders,
    COUNT(CASE WHEN email NOT LIKE '%@example.com' AND email NOT LIKE '%@testuser.com' THEN 1 END) as other_orders
FROM orders;

-- Show all current orders
SELECT 
    'ALL CURRENT ORDERS' as info,
    id,
    customer_name,
    email,
    status,
    total,
    furniture_type,
    created_at::date as order_date,
    CASE 
        WHEN email LIKE '%@example.com' THEN 'Example Data'
        WHEN email LIKE '%@testuser.com' THEN 'Test User'
        ELSE 'Other'
    END as data_type
FROM orders 
ORDER BY created_at DESC;

-- Check order items
SELECT 
    'ORDER ITEMS STATUS' as info,
    COUNT(*) as total_items,
    COUNT(DISTINCT order_id) as orders_with_items
FROM order_items;

-- Check order timeline
SELECT 
    'ORDER TIMELINE STATUS' as info,
    COUNT(*) as total_timeline_events,
    COUNT(DISTINCT order_id) as orders_with_timeline
FROM order_timeline;

-- Check profiles for test users
SELECT 
    'TEST USER PROFILES' as info,
    COUNT(*) as profile_count
FROM profiles 
WHERE email LIKE '%@testuser.com';

-- Show detailed breakdown by email domain
SELECT 
    'EMAIL DOMAIN BREAKDOWN' as info,
    CASE 
        WHEN email LIKE '%@example.com' THEN 'example.com'
        WHEN email LIKE '%@testuser.com' THEN 'testuser.com'
        ELSE 'other'
    END as domain,
    COUNT(*) as order_count,
    SUM(total) as total_value
FROM orders
GROUP BY 
    CASE 
        WHEN email LIKE '%@example.com' THEN 'example.com'
        WHEN email LIKE '%@testuser.com' THEN 'testuser.com'
        ELSE 'other'
    END;

-- Check if we have the specific test users
SELECT 
    'SPECIFIC TEST USERS CHECK' as info,
    email,
    customer_name,
    status,
    total,
    created_at
FROM orders 
WHERE email IN ('alex.martinez@testuser.com', 'jennifer.chen@testuser.com')
ORDER BY email;

-- Check auth users for test accounts
SELECT 
    'AUTH USERS CHECK' as info,
    COUNT(*) as total_auth_users
FROM auth.users 
WHERE email LIKE '%@testuser.com';

-- Show recent activity
SELECT 
    'RECENT ACTIVITY' as info,
    customer_name,
    email,
    status,
    created_at,
    updated_at,
    EXTRACT(EPOCH FROM (NOW() - created_at))/3600 as hours_since_created
FROM orders 
ORDER BY created_at DESC 
LIMIT 10;

SELECT '=== DIAGNOSIS COMPLETE ===' AS result;

-- Provide recommendations based on findings
SELECT 
    'RECOMMENDATIONS' as section,
    CASE 
        WHEN (SELECT COUNT(*) FROM orders WHERE email LIKE '%@testuser.com') = 0 
        THEN 'Need to create test user orders'
        WHEN (SELECT COUNT(*) FROM orders WHERE email LIKE '%@example.com') = 0 
        THEN 'Need to create example orders'
        ELSE 'Orders exist - check for data consistency'
    END as action_needed;
