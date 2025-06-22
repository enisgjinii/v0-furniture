-- Check All Orders Tables Structure and Data
-- This script examines all orders-related tables

-- Step 1: Check if tables exist
SELECT 
  'Table Existence Check' as info,
  table_name,
  CASE WHEN table_name IS NOT NULL THEN 'EXISTS' ELSE 'MISSING' END as status
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name IN ('orders', 'order_items', 'order_timeline', 'order_processing')
ORDER BY table_name;

-- Step 2: Check orders table structure
SELECT 'Orders table structure:' as info;
SELECT 
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns 
WHERE table_schema = 'public' 
AND table_name = 'orders'
ORDER BY ordinal_position;

-- Step 3: Check order_items table structure
SELECT 'Order items table structure:' as info;
SELECT 
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns 
WHERE table_schema = 'public' 
AND table_name = 'order_items'
ORDER BY ordinal_position;

-- Step 4: Check order_timeline table structure
SELECT 'Order timeline table structure:' as info;
SELECT 
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns 
WHERE table_schema = 'public' 
AND table_name = 'order_timeline'
ORDER BY ordinal_position;

-- Step 5: Check order_processing table structure (if exists)
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'order_processing' AND table_schema = 'public') THEN
    RAISE NOTICE 'Order processing table exists';
  ELSE
    RAISE NOTICE 'Order processing table does not exist';
  END IF;
END $$;

-- Step 6: Check RLS status for all tables
SELECT 
  'RLS Status Check' as info,
  schemaname,
  tablename,
  rowsecurity as rls_enabled
FROM pg_tables 
WHERE tablename IN ('orders', 'order_items', 'order_timeline', 'order_processing')
AND schemaname = 'public'
ORDER BY tablename;

-- Step 7: Check existing policies
SELECT 
  'Existing Policies' as info,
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
AND schemaname = 'public'
ORDER BY tablename, policyname;

-- Step 8: Count records in each table
SELECT 'Record counts:' as info;

-- Count orders
SELECT 'orders' as table_name, COUNT(*)::text as record_count FROM orders
UNION ALL
SELECT 'order_items' as table_name, COUNT(*)::text as record_count FROM order_items
UNION ALL
SELECT 'order_timeline' as table_name, COUNT(*)::text as record_count FROM order_timeline;

-- Step 9: Show sample data from orders (if any)
SELECT 'Sample orders data:' as info;
SELECT 
  id,
  customer_name,
  email,
  status,
  total,
  created_at
FROM orders 
ORDER BY created_at DESC 
LIMIT 5;

-- Step 10: Show sample data from order_items (if any)
SELECT 'Sample order items data:' as info;
SELECT 
  id,
  order_id,
  description,
  price,
  quantity
FROM order_items 
ORDER BY created_at DESC 
LIMIT 5;

-- Step 11: Show sample data from order_timeline (if any)
SELECT 'Sample order timeline data:' as info;
SELECT 
  id,
  order_id,
  status,
  details,
  created_at
FROM order_timeline 
ORDER BY created_at DESC 
LIMIT 5;
