-- Check order_processing table structure
SELECT 'Order processing table structure:' as info;

SELECT 
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns 
WHERE table_schema = 'public' 
AND table_name = 'order_processing'
ORDER BY ordinal_position;

-- Check if table exists and show sample data
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'order_processing' AND table_schema = 'public') THEN
    RAISE NOTICE 'Order processing table exists';
    
    -- Show sample data
    PERFORM * FROM order_processing LIMIT 1;
    
  ELSE
    RAISE NOTICE 'Order processing table does not exist';
  END IF;
END $$;

-- Show any existing data
SELECT 'Existing order_processing data:' as info;
SELECT * FROM order_processing LIMIT 5;
