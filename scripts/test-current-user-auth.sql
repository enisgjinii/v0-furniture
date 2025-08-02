-- Test current user authentication and roles
SELECT 
  auth.uid() as current_user_id,
  auth.email() as current_user_email;

-- Check if current user has admin role
SELECT 
  user_has_role_safe(auth.uid(), 'admin') as has_admin_role;

-- Check user roles directly from tables
SELECT 
  ur.user_id,
  r.name as role_name,
  ur.created_at
FROM user_roles ur
JOIN roles r ON ur.role_id = r.id
WHERE ur.user_id = auth.uid();

-- Check if the user exists in profiles
SELECT 
  id,
  email,
  created_at
FROM auth.users
WHERE id = auth.uid();
