-- Verify admin role assignment and create if needed
DO $$
DECLARE
  admin_role_id UUID;
  dev_user_id UUID := 'a4e79c1c-0386-43e2-92ca-105df9653b7d';
  admin_assignment_exists BOOLEAN;
BEGIN
  RAISE NOTICE '=== Admin Role Assignment Verification ===';
  
  -- Step 1: Check if admin role exists
  SELECT 'Admin role check:' as step, id, name, description 
  FROM user_roles 
  WHERE name = 'admin';
  
  SELECT id INTO admin_role_id FROM user_roles WHERE name = 'admin';
  
  IF admin_role_id IS NULL THEN
    RAISE NOTICE 'Admin role not found, creating...';
    INSERT INTO user_roles (name, description) 
    VALUES ('admin', 'System Administrator') 
    RETURNING id INTO admin_role_id;
    RAISE NOTICE 'Admin role created with ID: %', admin_role_id;
  ELSE
    RAISE NOTICE 'Admin role exists with ID: %', admin_role_id;
  END IF;
  
  -- Step 2: Check current user
  SELECT 'Current user check:' as step, auth.uid() as current_user_id, auth.email() as current_user_email;
  
  -- Step 3: Show all users
  SELECT 'All users:' as step, id, email, created_at FROM auth.users ORDER BY created_at;
  
  -- Step 4: Check if dev user has admin role
  SELECT EXISTS (
    SELECT 1 FROM role_assignments 
    WHERE user_id = dev_user_id AND role_id = admin_role_id
  ) INTO admin_assignment_exists;
  
  IF NOT admin_assignment_exists THEN
    RAISE NOTICE 'Assigning admin role to dev user...';
    INSERT INTO role_assignments (user_id, role_id, assigned_by, notes)
    VALUES (dev_user_id, admin_role_id, dev_user_id, 'Auto-assigned by setup script');
    RAISE NOTICE 'Admin role assigned to dev user';
  ELSE
    RAISE NOTICE 'Dev user already has admin role';
  END IF;
  
  -- Step 5: Show all admin assignments
  SELECT 
    'All admin assignments:' as step,
    ra.user_id,
    u.email,
    ur.name as role_name,
    ra.assigned_at
  FROM role_assignments ra
  JOIN user_roles ur ON ra.role_id = ur.id
  LEFT JOIN auth.users u ON ra.user_id = u.id
  WHERE ur.name = 'admin';
  
  -- Step 6: Final verification
  SELECT 
    'Final verification:' as step,
    ra.user_id,
    u.email,
    ur.name as role_name,
    ra.assigned_at
  FROM role_assignments ra
  JOIN user_roles ur ON ra.role_id = ur.id
  LEFT JOIN auth.users u ON ra.user_id = u.id
  WHERE ra.user_id = dev_user_id AND ur.name = 'admin';
  
  RAISE NOTICE '=== End Admin Role Assignment Verification ===';
END;
$$;
