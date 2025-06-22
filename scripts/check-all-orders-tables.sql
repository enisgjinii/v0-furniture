-- Check all orders-related tables structure and data

-- 1. Check if orders-related tables exist
SELECT 'CHECKING TABLE EXISTENCE' AS section;

SELECT 
    schemaname,
    tablename,
    tableowner,
    hasindexes,
    hasrules,
    hastriggers
FROM pg_tables 
WHERE tablename IN ('orders', 'order_items', 'order_timeline', 'order_processing')
AND schemaname = 'public'
ORDER BY tablename;

-- 2. Check orders table structure
SELECT 'ORDERS TABLE STRUCTURE' AS section;

SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default,
    character_maximum_length
FROM information_schema.columns 
WHERE table_schema = 'public' 
AND table_name = 'orders'
ORDER BY ordinal_position;

-- 3. Check order_items table structure
SELECT 'ORDER_ITEMS TABLE STRUCTURE' AS section;

SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default,
    character_maximum_length
FROM information_schema.columns 
WHERE table_schema = 'public' 
AND table_name = 'order_items'
ORDER BY ordinal_position;

-- 4. Check order_timeline table structure
SELECT 'ORDER_TIMELINE TABLE STRUCTURE' AS section;

SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default,
    character_maximum_length
FROM information_schema.columns 
WHERE table_schema = 'public' 
AND table_name = 'order_timeline'
ORDER BY ordinal_position;

-- 5. Check order_processing table structure (if exists)
SELECT 'ORDER_PROCESSING TABLE STRUCTURE' AS section;

SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default,
    character_maximum_length
FROM information_schema.columns 
WHERE table_schema = 'public' 
AND table_name = 'order_processing'
ORDER BY ordinal_position;

-- 6. Check RLS policies on orders tables
SELECT 'RLS POLICIES ON ORDERS TABLES' AS section;

SELECT 
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd,
    qual,
    with_check
FROM pg_policies 
WHERE tablename IN ('orders', 'order_items', 'order_timeline', 'order_processing')
ORDER BY tablename, policyname;

-- 7. Check current data counts
SELECT 'DATA COUNTS' AS section;

-- Orders count
SELECT 'orders' as table_name, COUNT(*) as record_count 
FROM orders
UNION ALL
-- Order items count
SELECT 'order_items' as table_name, COUNT(*) as record_count 
FROM order_items
UNION ALL
-- Order timeline count
SELECT 'order_timeline' as table_name, COUNT(*) as record_count 
FROM order_timeline
UNION ALL
-- Order processing count (if table exists)
SELECT 'order_processing' as table_name, 
       CASE 
         WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'order_processing' AND table_schema = 'public')
         THEN (SELECT COUNT(*)::text FROM order_processing)
         ELSE 'Table does not exist'
       END as record_count;

-- 8. Check sample orders data
SELECT 'SAMPLE ORDERS DATA' AS section;

SELECT 
    id,
    customer_name,
    email,
    status,
    total,
    furniture_type,
    created_at::date as order_date
FROM orders 
ORDER BY created_at DESC 
LIMIT 10;

-- 9. Check foreign key constraints
SELECT 'FOREIGN KEY CONSTRAINTS' AS section;

SELECT
    tc.table_name,
    kcu.column_name,
    ccu.table_name AS foreign_table_name,
    ccu.column_name AS foreign_column_name,
    tc.constraint_name
FROM information_schema.table_constraints AS tc
JOIN information_schema.key_column_usage AS kcu
    ON tc.constraint_name = kcu.constraint_name
    AND tc.table_schema = kcu.table_schema
JOIN information_schema.constraint_column_usage AS ccu
    ON ccu.constraint_name = tc.constraint_name
    AND ccu.table_schema = tc.table_schema
WHERE tc.constraint_type = 'FOREIGN KEY'
AND tc.table_name IN ('orders', 'order_items', 'order_timeline', 'order_processing')
ORDER BY tc.table_name;

-- 10. Check indexes on orders tables
SELECT 'INDEXES ON ORDERS TABLES' AS section;

SELECT 
    schemaname,
    tablename,
    indexname,
    indexdef
FROM pg_indexes 
WHERE tablename IN ('orders', 'order_items', 'order_timeline', 'order_processing')
AND schemaname = 'public'
ORDER BY tablename, indexname;

-- 11. Check current user permissions
SELECT 'CURRENT USER AND PERMISSIONS' AS section;

SELECT 
    current_user as current_user,
    session_user as session_user,
    current_database() as current_database;

-- Check if current user can select from orders
SELECT 'TESTING SELECT PERMISSIONS' AS section;

SELECT 
    'Can select from orders: ' || 
    CASE 
        WHEN has_table_privilege(current_user, 'orders', 'SELECT') THEN 'YES'
        ELSE 'NO'
    END as orders_select_permission,
    'Can insert into orders: ' || 
    CASE 
        WHEN has_table_privilege(current_user, 'orders', 'INSERT') THEN 'YES'
        ELSE 'NO'
    END as orders_insert_permission,
    'Can update orders: ' || 
    CASE 
        WHEN has_table_privilege(current_user, 'orders', 'UPDATE') THEN 'YES'
        ELSE 'NO'
    END as orders_update_permission;
