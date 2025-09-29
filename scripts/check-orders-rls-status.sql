-- Check if RLS is enabled on orders table
SELECT 
    schemaname,
    tablename,
    rowsecurity as rls_enabled
FROM pg_tables 
WHERE schemaname = 'public' AND tablename = 'orders';

-- Show all RLS policies on orders table
SELECT 
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd as command,
    qual as using_expression,
    with_check as with_check_expression
FROM pg_policies
WHERE tablename = 'orders'
ORDER BY policyname;

-- Test if current role can access orders
SELECT COUNT(*) as accessible_orders FROM orders;
