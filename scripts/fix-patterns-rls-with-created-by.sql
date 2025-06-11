-- Fix RLS policies for patterns table using the correct column name: created_by

-- Drop existing policies
DROP POLICY IF EXISTS "patterns_select_policy" ON patterns;
DROP POLICY IF EXISTS "patterns_insert_policy" ON patterns;
DROP POLICY IF EXISTS "patterns_update_policy" ON patterns;
DROP POLICY IF EXISTS "patterns_delete_policy" ON patterns;

-- Ensure the helper function exists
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

-- Create new RLS policies for patterns table using created_by
CREATE POLICY "patterns_select_policy" ON patterns
    FOR SELECT
    USING (
        -- Everyone can read active patterns
        active = true OR 
        -- Users can read their own patterns
        created_by = auth.uid() OR
        -- Admins and operators can read all patterns
        user_has_role(auth.uid(), 'admin') OR
        user_has_role(auth.uid(), 'operator')
    );

CREATE POLICY "patterns_insert_policy" ON patterns
    FOR INSERT
    WITH CHECK (
        -- Must be authenticated
        auth.uid() IS NOT NULL AND
        -- Must set created_by to current user
        created_by = auth.uid() AND
        -- Only admins can create patterns
        user_has_role(auth.uid(), 'admin')
    );

CREATE POLICY "patterns_update_policy" ON patterns
    FOR UPDATE
    USING (
        -- Users can update their own patterns OR admins/operators can update any
        created_by = auth.uid() OR
        user_has_role(auth.uid(), 'admin') OR
        user_has_role(auth.uid(), 'operator')
    )
    WITH CHECK (
        -- Users can update their own patterns OR admins/operators can update any
        created_by = auth.uid() OR
        user_has_role(auth.uid(), 'admin') OR
        user_has_role(auth.uid(), 'operator')
    );

CREATE POLICY "patterns_delete_policy" ON patterns
    FOR DELETE
    USING (
        -- Users can delete their own patterns OR only admins can delete any
        created_by = auth.uid() OR
        user_has_role(auth.uid(), 'admin')
    );

-- Grant permissions
GRANT SELECT, INSERT, UPDATE, DELETE ON patterns TO authenticated;
GRANT EXECUTE ON FUNCTION user_has_role(UUID, TEXT) TO authenticated;

RAISE NOTICE 'Patterns RLS policies updated successfully using created_by column';
