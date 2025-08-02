-- Verify all table fixes have been applied correctly

-- Check that all tables have proper audit fields
SELECT 
  t.table_name,
  CASE WHEN EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = t.table_name AND column_name = 'created_at'
  ) THEN '✓' ELSE '✗' END as has_created_at,
  CASE WHEN EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = t.table_name AND column_name = 'updated_at'
  ) THEN '✓' ELSE '✗' END as has_updated_at,
  CASE WHEN EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = t.table_name AND column_name = 'created_by'
  ) THEN '✓' ELSE '✗' END as has_created_by
FROM information_schema.tables t
WHERE t.table_schema = 'public' 
  AND t.table_type = 'BASE TABLE'
ORDER BY t.table_name;

-- Check RLS is enabled on all tables
SELECT 
  schemaname,
  tablename,
  rowsecurity as rls_enabled
FROM pg_tables 
WHERE schemaname = 'public'
ORDER BY tablename;

-- Check that edge_options table is working correctly
SELECT 
  'edge_options' as table_name,
  COUNT(*) as total_records,
  COUNT(*) FILTER (WHERE active = true) as active_records
FROM public.edge_options;

-- Test edge option creation permissions
SELECT 
  'Edge options permissions test' as test_name,
  CASE 
    WHEN user_has_role_safe(auth.uid(), 'admin') THEN 'ADMIN ACCESS GRANTED'
    ELSE 'NO ADMIN ACCESS'
  END as admin_status;

-- Verify foreign key constraints
SELECT 
  tc.table_name,
  tc.constraint_name,
  tc.constraint_type,
  kcu.column_name,
  ccu.table_name AS foreign_table_name,
  ccu.column_name AS foreign_column_name
FROM information_schema.table_constraints tc
JOIN information_schema.key_column_usage kcu 
  ON tc.constraint_name = kcu.constraint_name
JOIN information_schema.constraint_column_usage ccu 
  ON ccu.constraint_name = tc.constraint_name
WHERE tc.constraint_type = 'FOREIGN KEY'
  AND tc.table_schema = 'public'
  AND tc.table_name IN ('edge_options', 'furniture_configurations', 'hardware_placements')
ORDER BY tc.table_name;

SELECT 'All table schema fixes verification completed!' as status;
