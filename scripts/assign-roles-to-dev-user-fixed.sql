-- First, let's find the dev user
DO $$
DECLARE
    dev_user_id UUID;
    admin_role_id UUID;
    operator_role_id UUID;
    user_role_id UUID;
BEGIN
    -- Find the dev user (adjust email as needed)
    SELECT id INTO dev_user_id 
    FROM auth.users 
    WHERE email ILIKE '%setles.si%' 
       OR email = 'dev@setles.si'
    LIMIT 1;
    
    IF dev_user_id IS NULL THEN
        RAISE NOTICE 'Dev user not found. Available users:';
        FOR dev_user_id IN 
            SELECT id FROM auth.users ORDER BY created_at DESC LIMIT 5
        LOOP
            RAISE NOTICE 'User ID: %, Email: %', dev_user_id, (SELECT email FROM auth.users WHERE id = dev_user_id);
        END LOOP;
        RETURN;
    END IF;
    
    RAISE NOTICE 'Found dev user: %', dev_user_id;
    
    -- Get role IDs
    SELECT id INTO admin_role_id FROM user_roles WHERE name = 'admin';
    SELECT id INTO operator_role_id FROM user_roles WHERE name = 'operator';
    SELECT id INTO user_role_id FROM user_roles WHERE name = 'user';
    
    -- Temporarily disable RLS for this operation
    SET row_security = off;
    
    -- Assign admin role
    INSERT INTO role_assignments (user_id, role_id, assigned_by, notes)
    VALUES (dev_user_id, admin_role_id, dev_user_id, 'Initial admin assignment')
    ON CONFLICT (user_id, role_id) DO NOTHING;
    
    -- Assign operator role
    INSERT INTO role_assignments (user_id, role_id, assigned_by, notes)
    VALUES (dev_user_id, operator_role_id, dev_user_id, 'Initial operator assignment')
    ON CONFLICT (user_id, role_id) DO NOTHING;
    
    -- Assign user role
    INSERT INTO role_assignments (user_id, role_id, assigned_by, notes)
    VALUES (dev_user_id, user_role_id, dev_user_id, 'Initial user assignment')
    ON CONFLICT (user_id, role_id) DO NOTHING;
    
    -- Re-enable RLS
    SET row_security = on;
    
    RAISE NOTICE 'Successfully assigned all roles to dev user';
    
END $$;

-- Verify the assignments
SELECT 
    u.email,
    ur.name as role_name,
    ra.assigned_at,
    ra.notes
FROM role_assignments ra
JOIN user_roles ur ON ra.role_id = ur.id
JOIN auth.users u ON ra.user_id = u.id
WHERE u.email ILIKE '%setles.si%' OR u.email = 'dev@setles.si'
ORDER BY u.email, ur.name;
