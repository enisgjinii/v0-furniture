-- Drop existing policies
DROP POLICY IF EXISTS "role_assignments_select" ON role_assignments;
DROP POLICY IF EXISTS "role_assignments_insert" ON role_assignments;
DROP POLICY IF EXISTS "role_assignments_update" ON role_assignments;
DROP POLICY IF EXISTS "role_assignments_delete" ON role_assignments;

-- Create a function to check if current user is admin (non-recursive)
CREATE OR REPLACE FUNCTION is_admin_user()
RETURNS BOOLEAN
LANGUAGE SQL
SECURITY DEFINER
AS $$
    SELECT EXISTS (
        SELECT 1 
        FROM role_assignments ra
        JOIN user_roles ur ON ra.role_id = ur.id
        WHERE ra.user_id = auth.uid()
        AND ur.name = 'admin'
    );
$$;

-- Create RLS policies for role_assignments
CREATE POLICY "role_assignments_select" ON role_assignments 
    FOR SELECT TO authenticated 
    USING (true);

CREATE POLICY "role_assignments_insert" ON role_assignments 
    FOR INSERT TO authenticated 
    WITH CHECK (is_admin_user());

CREATE POLICY "role_assignments_update" ON role_assignments 
    FOR UPDATE TO authenticated 
    USING (is_admin_user())
    WITH CHECK (is_admin_user());

CREATE POLICY "role_assignments_delete" ON role_assignments 
    FOR DELETE TO authenticated 
    USING (is_admin_user());

-- Grant necessary permissions
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT SELECT ON user_roles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON role_assignments TO authenticated;

SELECT 'RLS policies updated successfully' as result;
