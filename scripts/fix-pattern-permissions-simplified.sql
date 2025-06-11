-- Simplified RLS policies for patterns table to allow admin operations

-- Drop existing policies
DROP POLICY IF EXISTS "patterns_select_policy" ON patterns;
DROP POLICY IF EXISTS "patterns_insert_policy" ON patterns;
DROP POLICY IF EXISTS "patterns_update_policy" ON patterns;
DROP POLICY IF EXISTS "patterns_delete_policy" ON patterns;

-- Recreate the helper function with better error handling
CREATE OR REPLACE FUNCTION user_has_role(user_uuid UUID, role_name TEXT)
RETURNS BOOLEAN AS $$
DECLARE
    has_role_result BOOLEAN := FALSE;
BEGIN
    -- Check if user exists and has the role
    SELECT EXISTS (
        SELECT 1 
        FROM role_assignments ra
        JOIN user_roles ur ON ra.role_id = ur.id
        WHERE ra.user_id = user_uuid AND ur.name = role_name
    ) INTO has_role_result;
    
    RETURN has_role_result;
EXCEPTION
    WHEN OTHERS THEN
        -- If there's any error, return false
        RETURN FALSE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create more permissive policies for testing
CREATE POLICY "patterns_select_policy" ON patterns
    FOR SELECT
    USING (true); -- Allow everyone to read all patterns for now

CREATE POLICY "patterns_insert_policy" ON patterns
    FOR INSERT
    WITH CHECK (
        auth.uid() IS NOT NULL AND
        created_by = auth.uid()
    );

-- More permissive update policy
CREATE POLICY "patterns_update_policy" ON patterns
    FOR UPDATE
    USING (
        auth.uid() IS NOT NULL AND (
            -- User owns the pattern
            created_by = auth.uid() OR
            -- User has admin role
            user_has_role(auth.uid(), 'admin') OR
            -- User has operator role
            user_has_role(auth.uid(), 'operator') OR
            -- Temporary: allow setles.si emails
            EXISTS (
                SELECT 1 FROM auth.users 
                WHERE id = auth.uid() 
                AND email LIKE '%setles.si%'
            )
        )
    )
    WITH CHECK (
        auth.uid() IS NOT NULL AND (
            created_by = auth.uid() OR
            user_has_role(auth.uid(), 'admin') OR
            user_has_role(auth.uid(), 'operator') OR
            EXISTS (
                SELECT 1 FROM auth.users 
                WHERE id = auth.uid() 
                AND email LIKE '%setles.si%'
            )
        )
    );

-- More permissive delete policy
CREATE POLICY "patterns_delete_policy" ON patterns
    FOR DELETE
    USING (
        auth.uid() IS NOT NULL AND (
            -- User owns the pattern
            created_by = auth.uid() OR
            -- User has admin role
            user_has_role(auth.uid(), 'admin') OR
            -- Temporary: allow setles.si emails
            EXISTS (
                SELECT 1 FROM auth.users 
                WHERE id = auth.uid() 
                AND email LIKE '%setles.si%'
            )
        )
    );

-- Grant permissions
GRANT SELECT, INSERT, UPDATE, DELETE ON patterns TO authenticated;
GRANT EXECUTE ON FUNCTION user_has_role(UUID, TEXT) TO authenticated;

RAISE NOTICE 'Simplified pattern RLS policies created successfully';
