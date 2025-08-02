-- Comprehensive debugging script for edge options creation

-- 1. Check current user authentication
SELECT 
  'Current User Info' as test_section,
  auth.uid() as current_user_id,
  auth.email() as current_user_email;

-- 2. Check if user has admin role
SELECT 
  'Admin Role Check' as test_section,
  user_has_role_safe(auth.uid(), 'admin') as is_admin,
  is_admin(auth.uid()) as is_admin_alt;

-- 3. Check edge_options table structure
SELECT 
  'Edge Options Table Structure' as test_section,
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns 
WHERE table_name = 'edge_options' 
  AND table_schema = 'public'
ORDER BY ordinal_position;

-- 4. Check RLS policies on edge_options
SELECT 
  'RLS Policies' as test_section,
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual,
  with_check
FROM pg_policies 
WHERE tablename = 'edge_options';

-- 5. Test basic insert permissions
SELECT 
  'Insert Permission Test' as test_section,
  CASE 
    WHEN user_has_role_safe(auth.uid(), 'admin') THEN 'Should be able to insert'
    ELSE 'No insert permission'
  END as insert_status;

-- 6. Check existing edge options
SELECT 
  'Existing Edge Options' as test_section,
  COUNT(*) as total_count,
  COUNT(*) FILTER (WHERE active = true) as active_count
FROM public.edge_options;

-- 7. Test manual insert (this will show the exact error)
DO $$
BEGIN
  BEGIN
    INSERT INTO public.edge_options (
      name, 
      description, 
      price_per_meter, 
      compatible_materials, 
      active,
      created_by
    ) VALUES (
      'Debug Test Edge Option',
      'Test description',
      5.99,
      ARRAY['Wood', 'MDF'],
      true,
      auth.uid()
    );
    
    RAISE NOTICE 'SUCCESS: Manual insert worked';
    
    -- Clean up the test record
    DELETE FROM public.edge_options WHERE name = 'Debug Test Edge Option';
    
  EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'ERROR: Manual insert failed - %', SQLERRM;
  END;
END $$;

-- 8. Check if RLS is blocking the insert
SELECT 
  'RLS Status' as test_section,
  schemaname,
  tablename,
  rowsecurity as rls_enabled
FROM pg_tables 
WHERE tablename = 'edge_options';

-- 9. Test RLS policy evaluation
SELECT 
  'RLS Policy Test' as test_section,
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM public.edge_options 
      WHERE true -- This should work if SELECT policy allows it
    ) THEN 'SELECT policy works'
    ELSE 'SELECT policy blocks'
  END as select_test;

-- 10. Check RPC functions exist and work
SELECT 
  'RPC Functions Test' as test_section,
  p.proname as function_name,
  pg_get_functiondef(p.oid) as function_body
FROM pg_proc p
JOIN pg_namespace n ON p.pronamespace = n.oid
WHERE n.nspname = 'public' 
  AND p.proname IN ('is_admin', 'user_has_role_safe');

-- 11. Direct role check without auth context
SELECT 
  'Direct Role Check' as test_section,
  EXISTS(
    SELECT 1 FROM role_assignments ra
    JOIN user_roles ur ON ra.role_id = ur.id
    WHERE ur.name = 'admin'
  ) as has_admin_role_direct;
