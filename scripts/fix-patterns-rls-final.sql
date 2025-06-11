-- Fix RLS policies for patterns table using existing role_assignments table

-- Drop existing policies
DROP POLICY IF EXISTS "patterns_select_policy" ON patterns;
DROP POLICY IF EXISTS "patterns_insert_policy" ON patterns;
DROP POLICY IF EXISTS "patterns_update_policy" ON patterns;
DROP POLICY IF EXISTS "patterns_delete_policy" ON patterns;

-- Create a helper function to check user roles using existing tables
CREATE OR REPLACE FUNCTION user_has_role(user_uuid UUID, role_name TEXT)
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 
        FROM role_assignments ra
        JOIN user_roles ur ON ra.role_id = ur.id
        WHERE ra.user_id = user_uuid AND ur.name = role_name
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create new RLS policies for patterns table
CREATE POLICY "patterns_select_policy" ON patterns
    FOR SELECT
    USING (
        active = true OR 
        auth.uid() = patterns.user_id OR
        user_has_role(auth.uid(), 'admin') OR
        user_has_role(auth.uid(), 'operator')
    );

CREATE POLICY "patterns_insert_policy" ON patterns
    FOR INSERT
    WITH CHECK (
        auth.uid() IS NOT NULL AND
        (
            auth.uid() = patterns.user_id OR
            user_has_role(auth.uid(), 'admin')
        )
    );

CREATE POLICY "patterns_update_policy" ON patterns
    FOR UPDATE
    USING (
        auth.uid() = patterns.user_id OR
        user_has_role(auth.uid(), 'admin') OR
        user_has_role(auth.uid(), 'operator')
    )
    WITH CHECK (
        auth.uid() = patterns.user_id OR
        user_has_role(auth.uid(), 'admin') OR
        user_has_role(auth.uid(), 'operator')
    );

CREATE POLICY "patterns_delete_policy" ON patterns
    FOR DELETE
    USING (
        auth.uid() = patterns.user_id OR
        user_has_role(auth.uid(), 'admin')
    );

-- Grant permissions
GRANT SELECT, INSERT, UPDATE, DELETE ON patterns TO authenticated;
GRANT EXECUTE ON FUNCTION user_has_role(UUID, TEXT) TO authenticated;

-- Also create RLS policies for role_assignments table if they don't exist
DO $$
BEGIN
    -- Check if RLS is enabled on role_assignments
    IF NOT EXISTS (
        SELECT 1 FROM pg_class c
        JOIN pg_namespace n ON n.oid = c.relnamespace
        WHERE c.relname = 'role_assignments' 
        AND n.nspname = current_schema()
        AND c.relrowsecurity = true
    ) THEN
        ALTER TABLE role_assignments ENABLE ROW LEVEL SECURITY;
        RAISE NOTICE 'Enabled RLS on role_assignments table';
    END IF;
END $$;

-- Drop existing role_assignments policies
DROP POLICY IF EXISTS "role_assignments_select_policy" ON role_assignments;
DROP POLICY IF EXISTS "role_assignments_insert_policy" ON role_assignments;
DROP POLICY IF EXISTS "role_assignments_update_policy" ON role_assignments;
DROP POLICY IF EXISTS "role_assignments_delete_policy" ON role_assignments;

-- Create RLS policies for role_assignments
CREATE POLICY "role_assignments_select_policy" ON role_assignments
    FOR SELECT
    USING (
        auth.uid() = user_id OR
        user_has_role(auth.uid(), 'admin') OR
        user_has_role(auth.uid(), 'operator')
    );

CREATE POLICY "role_assignments_insert_policy" ON role_assignments
    FOR INSERT
    WITH CHECK (
        user_has_role(auth.uid(), 'admin')
    );

CREATE POLICY "role_assignments_update_policy" ON role_assignments
    FOR UPDATE
    USING (
        user_has_role(auth.uid(), 'admin')
    );

CREATE POLICY "role_assignments_delete_policy" ON role_assignments
    FOR DELETE
    USING (
        user_has_role(auth.uid(), 'admin')
    );

-- Grant permissions on role_assignments
GRANT SELECT, INSERT, UPDATE, DELETE ON role_assignments TO authenticated;

-- Also ensure user_roles table has proper RLS
DO $$
BEGIN
    -- Check if RLS is enabled on user_roles
    IF NOT EXISTS (
        SELECT 1 FROM pg_class c
        JOIN pg_namespace n ON n.oid = c.relnamespace
        WHERE c.relname = 'user_roles' 
        AND n.nspname = current_schema()
        AND c.relrowsecurity = true
    ) THEN
        ALTER TABLE user_roles ENABLE ROW LEVEL SECURITY;
        RAISE NOTICE 'Enabled RLS on user_roles table';
    END IF;
END $$;

-- Drop existing user_roles policies
DROP POLICY IF EXISTS "user_roles_select_policy" ON user_roles;

-- Create RLS policy for user_roles (read-only for authenticated users)
CREATE POLICY "user_roles_select_policy" ON user_roles
    FOR SELECT
    USING (true); -- All authenticated users can read roles

-- Grant permissions on user_roles
GRANT SELECT ON user_roles TO authenticated;

RAISE NOTICE 'All RLS policies updated successfully with existing role_assignments table';
