-- Create RPC function to check if current user has a specific role
CREATE OR REPLACE FUNCTION has_role(role_name TEXT)
RETURNS BOOLEAN
LANGUAGE SQL
SECURITY DEFINER
AS $$
    SELECT EXISTS (
        SELECT 1 
        FROM role_assignments ra
        JOIN user_roles ur ON ra.role_id = ur.id
        WHERE ra.user_id = auth.uid()
        AND ur.name = role_name
    );
$$;

-- Create RPC function to get current user's roles
CREATE OR REPLACE FUNCTION get_user_roles()
RETURNS TABLE(
    role_id UUID,
    role_name TEXT,
    role_description TEXT,
    permissions JSONB
)
LANGUAGE SQL
SECURITY DEFINER
AS $$
    SELECT 
        ur.id,
        ur.name,
        ur.description,
        ur.permissions
    FROM role_assignments ra
    JOIN user_roles ur ON ra.role_id = ur.id
    WHERE ra.user_id = auth.uid();
$$;

-- Create RPC function to get all users with their roles (admin only)
CREATE OR REPLACE FUNCTION get_users_with_roles()
RETURNS TABLE(
    user_id UUID,
    user_email TEXT,
    full_name TEXT,
    roles JSONB
)
LANGUAGE SQL
SECURITY DEFINER
AS $$
    SELECT 
        u.id,
        u.email,
        COALESCE(p.full_name, u.email) as full_name,
        COALESCE(
            jsonb_agg(
                jsonb_build_object(
                    'id', ur.id,
                    'name', ur.name,
                    'description', ur.description
                )
            ) FILTER (WHERE ur.id IS NOT NULL),
            '[]'::jsonb
        ) as roles
    FROM auth.users u
    LEFT JOIN profiles p ON u.id = p.id
    LEFT JOIN role_assignments ra ON u.id = ra.user_id
    LEFT JOIN user_roles ur ON ra.role_id = ur.id
    WHERE (
        SELECT EXISTS (
            SELECT 1 
            FROM role_assignments admin_ra
            JOIN user_roles admin_ur ON admin_ra.role_id = admin_ur.id
            WHERE admin_ra.user_id = auth.uid()
            AND admin_ur.name = 'admin'
        )
    )
    GROUP BY u.id, u.email, p.full_name;
$$;

-- Create RPC function to check if a specific user has a role (admin only)
CREATE OR REPLACE FUNCTION user_has_role(target_user_id UUID, role_name TEXT)
RETURNS BOOLEAN
LANGUAGE SQL
SECURITY DEFINER
AS $$
    SELECT EXISTS (
        SELECT 1 
        FROM role_assignments ra
        JOIN user_roles ur ON ra.role_id = ur.id
        WHERE ra.user_id = target_user_id
        AND ur.name = role_name
    )
    AND (
        SELECT EXISTS (
            SELECT 1 
            FROM role_assignments admin_ra
            JOIN user_roles admin_ur ON admin_ra.role_id = admin_ur.id
            WHERE admin_ra.user_id = auth.uid()
            AND admin_ur.name = 'admin'
        )
    );
$$;

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION has_role(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION get_user_roles() TO authenticated;
GRANT EXECUTE ON FUNCTION get_users_with_roles() TO authenticated;
GRANT EXECUTE ON FUNCTION user_has_role(UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION is_admin_user() TO authenticated;

SELECT 'RPC functions created successfully' as result;
