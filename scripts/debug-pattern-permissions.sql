-- Debug script to check pattern permissions and user roles

-- Check current user
SELECT 
    'Current User ID: ' || auth.uid()::text as info
UNION ALL
SELECT 
    'Current User Email: ' || COALESCE(auth.email(), 'No email') as info;

-- Check user's role assignments
SELECT 
    'User Roles:' as category,
    ur.name as role_name,
    ra.assigned_at
FROM role_assignments ra
JOIN user_roles ur ON ra.role_id = ur.id
WHERE ra.user_id = auth.uid();

-- Check if user_has_role function works
SELECT 
    'Admin Role Check: ' || user_has_role(auth.uid(), 'admin')::text as info
UNION ALL
SELECT 
    'Operator Role Check: ' || user_has_role(auth.uid(), 'operator')::text as info;

-- Check patterns and their ownership
SELECT 
    'Pattern Ownership:' as category,
    p.name,
    p.created_by,
    CASE 
        WHEN p.created_by = auth.uid() THEN 'OWNED BY YOU'
        ELSE 'OWNED BY OTHER'
    END as ownership,
    p.active
FROM patterns p
ORDER BY p.created_at DESC
LIMIT 10;

-- Check what the RLS policies would allow
SELECT 
    'RLS Policy Test:' as category,
    p.name,
    CASE 
        WHEN p.created_by = auth.uid() OR user_has_role(auth.uid(), 'admin') OR user_has_role(auth.uid(), 'operator')
        THEN 'CAN UPDATE'
        ELSE 'CANNOT UPDATE'
    END as update_permission,
    CASE 
        WHEN p.created_by = auth.uid() OR user_has_role(auth.uid(), 'admin')
        THEN 'CAN DELETE'
        ELSE 'CANNOT DELETE'
    END as delete_permission
FROM patterns p
ORDER BY p.created_at DESC
LIMIT 5;
