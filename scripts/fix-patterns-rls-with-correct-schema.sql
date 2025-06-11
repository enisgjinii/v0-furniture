-- Fix RLS policies for patterns table with correct user_roles schema

-- First, let's create a user_role_assignments table if it doesn't exist
DO $$
BEGIN
    -- Check if user_role_assignments table exists
    IF NOT EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'user_role_assignments') THEN
        RAISE NOTICE 'Creating user_role_assignments table...';
        
        CREATE TABLE user_role_assignments (
            id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
            user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
            role_id UUID REFERENCES user_roles(id) ON DELETE CASCADE,
            assigned_by UUID REFERENCES auth.users(id),
            assigned_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
            UNIQUE(user_id, role_id)
        );
        
        -- Create indexes
        CREATE INDEX IF NOT EXISTS idx_user_role_assignments_user_id ON user_role_assignments(user_id);
        CREATE INDEX IF NOT EXISTS idx_user_role_assignments_role_id ON user_role_assignments(role_id);
        
        -- Enable RLS
        ALTER TABLE user_role_assignments ENABLE ROW LEVEL SECURITY;
        
        -- Create RLS policies for user_role_assignments
        CREATE POLICY "user_role_assignments_select_policy" ON user_role_assignments
            FOR SELECT
            USING (
                auth.uid() = user_id OR
                auth.uid() IN (
                    SELECT ura.user_id 
                    FROM user_role_assignments ura
                    JOIN user_roles ur ON ura.role_id = ur.id
                    WHERE ur.name IN ('admin', 'operator')
                )
            );
        
        CREATE POLICY "user_role_assignments_insert_policy" ON user_role_assignments
            FOR INSERT
            WITH CHECK (
                auth.uid() IN (
                    SELECT ura.user_id 
                    FROM user_role_assignments ura
                    JOIN user_roles ur ON ura.role_id = ur.id
                    WHERE ur.name = 'admin'
                )
            );
        
        CREATE POLICY "user_role_assignments_update_policy" ON user_role_assignments
            FOR UPDATE
            USING (
                auth.uid() IN (
                    SELECT ura.user_id 
                    FROM user_role_assignments ura
                    JOIN user_roles ur ON ura.role_id = ur.id
                    WHERE ur.name = 'admin'
                )
            );
        
        CREATE POLICY "user_role_assignments_delete_policy" ON user_role_assignments
            FOR DELETE
            USING (
                auth.uid() IN (
                    SELECT ura.user_id 
                    FROM user_role_assignments ura
                    JOIN user_roles ur ON ura.role_id = ur.id
                    WHERE ur.name = 'admin'
                )
            );
        
        GRANT SELECT, INSERT, UPDATE, DELETE ON user_role_assignments TO authenticated;
        
        RAISE NOTICE 'user_role_assignments table created successfully';
    ELSE
        RAISE NOTICE 'user_role_assignments table already exists';
    END IF;
END $$;

-- Now fix the patterns table RLS policies
DROP POLICY IF EXISTS "patterns_select_policy" ON patterns;
DROP POLICY IF EXISTS "patterns_insert_policy" ON patterns;
DROP POLICY IF EXISTS "patterns_update_policy" ON patterns;
DROP POLICY IF EXISTS "patterns_delete_policy" ON patterns;

-- Create a helper function to check user roles
CREATE OR REPLACE FUNCTION user_has_role(user_uuid UUID, role_name TEXT)
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 
        FROM user_role_assignments ura
        JOIN user_roles ur ON ura.role_id = ur.id
        WHERE ura.user_id = user_uuid AND ur.name = role_name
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

RAISE NOTICE 'Patterns table RLS policies updated with correct user_roles schema';
