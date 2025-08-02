-- Test edge option creation functionality
DO $$
DECLARE
  test_user_id UUID := 'a4e79c1c-0386-43e2-92ca-105df9653b7d'; -- dev@setles.si
  new_edge_option_id UUID;
  is_user_admin BOOLEAN;
BEGIN
  RAISE NOTICE '=== Testing Edge Option Creation ===';
  
  -- Test 1: Check if test user is admin
  SELECT is_admin(test_user_id) INTO is_user_admin;
  RAISE NOTICE 'Test user % is admin: %', test_user_id, is_user_admin;
  
  IF NOT is_user_admin THEN
    RAISE NOTICE 'User is not admin, cannot proceed with creation test';
    RETURN;
  END IF;
  
  -- Test 2: Try to insert a test edge option
  BEGIN
    INSERT INTO edge_options (
      name,
      description,
      price_per_meter,
      compatible_materials,
      active,
      created_by
    ) VALUES (
      'Test Edge Option ' || extract(epoch from now()),
      'This is a test edge option created by script',
      5.99,
      ARRAY['mdf', 'plywood'],
      true,
      test_user_id
    ) RETURNING id INTO new_edge_option_id;
    
    RAISE NOTICE 'Successfully created test edge option with ID: %', new_edge_option_id;
    
    -- Test 3: Verify the created edge option
    PERFORM 1 FROM edge_options WHERE id = new_edge_option_id;
    IF FOUND THEN
      RAISE NOTICE 'Test edge option verified in database';
    ELSE
      RAISE NOTICE 'ERROR: Test edge option not found after creation';
    END IF;
    
    -- Test 4: Clean up - delete the test edge option
    DELETE FROM edge_options WHERE id = new_edge_option_id;
    RAISE NOTICE 'Test edge option cleaned up';
    
  EXCEPTION
    WHEN OTHERS THEN
      RAISE NOTICE 'ERROR creating test edge option: %', SQLERRM;
  END;
  
  RAISE NOTICE '=== End Edge Option Creation Test ===';
END;
$$;

-- Show current edge options count
SELECT 
  'Current edge options count:' as info,
  COUNT(*)::text as total_count,
  COUNT(*) FILTER (WHERE active = true)::text as active_count
FROM edge_options;

-- Test RLS policies by trying to select as different users
SELECT 
  'RLS Test - Admin user can see all:' as info,
  COUNT(*) as visible_count
FROM edge_options
WHERE is_admin('a4e79c1c-0386-43e2-92ca-105df9653b7d');

-- Test the RPC functions directly
SELECT 
  'RPC Function Tests:' as info,
  is_admin('a4e79c1c-0386-43e2-92ca-105df9653b7d') as admin_check,
  user_has_role_safe('a4e79c1c-0386-43e2-92ca-105df9653b7d', 'admin') as role_check;
