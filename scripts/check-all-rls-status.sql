-- Check RLS status for all main tables

SELECT 
  schemaname,
  tablename,
  rowsecurity as rls_enabled
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename IN ('categories', 'finish_types', 'orders', 'materials', 'edge_options')
ORDER BY tablename;

-- Show all policies for these tables
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename IN ('categories', 'finish_types', 'orders', 'materials', 'edge_options')
ORDER BY tablename, policyname;
