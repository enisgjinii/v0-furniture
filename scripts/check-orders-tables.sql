-- Check if orders-related tables exist and their structure
SELECT 'Checking orders table structure:' AS message;

SELECT table_name, column_name, data_type, is_nullable
FROM information_schema.columns 
WHERE table_name = 'orders' 
AND table_schema = 'public'
ORDER BY ordinal_position;

SELECT 'Checking order_items table structure:' AS message;

SELECT table_name, column_name, data_type, is_nullable
FROM information_schema.columns 
WHERE table_name = 'order_items' 
AND table_schema = 'public'
ORDER BY ordinal_position;

SELECT 'Checking order_timeline table structure:' AS message;

SELECT table_name, column_name, data_type, is_nullable
FROM information_schema.columns 
WHERE table_name = 'order_timeline' 
AND table_schema = 'public'
ORDER BY ordinal_position;

SELECT 'Checking existing orders:' AS message;

SELECT COUNT(*) as total_orders FROM orders WHERE EXISTS (SELECT 1 FROM orders);

SELECT 'Checking for test orders:' AS message;

SELECT id, customer_name, status, total 
FROM orders 
WHERE id LIKE 'test-%' 
LIMIT 10;
