-- Create role_assignments table if it doesn't exist
CREATE TABLE IF NOT EXISTS role_assignments (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID NOT NULL,
    role_id UUID NOT NULL REFERENCES user_roles(id) ON DELETE CASCADE,
    assigned_by UUID,
    assigned_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    notes TEXT,
    UNIQUE(user_id, role_id)
);

-- Enable RLS on role_assignments table
ALTER TABLE role_assignments ENABLE ROW LEVEL SECURITY;

-- Create RLS policy for role_assignments
DROP POLICY IF EXISTS "Admin can manage role assignments" ON role_assignments;
CREATE POLICY "Admin can manage role assignments" ON role_assignments
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM role_assignments ra
            JOIN user_roles ur ON ra.role_id = ur.id
            WHERE ra.user_id = auth.uid() AND ur.name = 'admin'
        )
        OR
        -- Users can view their own role assignments
        user_id = auth.uid()
    );

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_role_assignments_user_id ON role_assignments(user_id);
CREATE INDEX IF NOT EXISTS idx_role_assignments_role_id ON role_assignments(role_id);

RAISE NOTICE 'Role assignments table created successfully.';
