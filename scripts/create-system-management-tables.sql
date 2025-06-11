-- Create pricing_rules table
CREATE TABLE IF NOT EXISTS pricing_rules (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    rule_type VARCHAR(50) NOT NULL CHECK (rule_type IN ('percentage', 'fixed', 'bulk')),
    conditions JSONB DEFAULT '{}',
    discount_percentage DECIMAL(5,2) CHECK (discount_percentage >= 0 AND discount_percentage <= 100),
    discount_amount DECIMAL(10,2) CHECK (discount_amount >= 0),
    active BOOLEAN DEFAULT true,
    valid_from DATE NOT NULL,
    valid_until DATE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    CONSTRAINT valid_discount CHECK (
        (rule_type = 'percentage' AND discount_percentage IS NOT NULL) OR
        (rule_type = 'fixed' AND discount_amount IS NOT NULL) OR
        (rule_type = 'bulk')
    ),
    CONSTRAINT valid_dates CHECK (valid_until IS NULL OR valid_until > valid_from)
);

-- Create user_roles table if it doesn't exist
CREATE TABLE IF NOT EXISTS user_roles (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name VARCHAR(50) UNIQUE NOT NULL,
    description TEXT,
    permissions JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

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

-- Create admin_activity_logs table if it doesn't exist
CREATE TABLE IF NOT EXISTS admin_activity_logs (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID NOT NULL,
    action_type VARCHAR(100) NOT NULL,
    entity_type VARCHAR(100) NOT NULL,
    entity_id VARCHAR(255) NOT NULL,
    details JSONB DEFAULT '{}',
    ip_address INET,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create product_change_logs table if it doesn't exist
CREATE TABLE IF NOT EXISTS product_change_logs (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    table_name VARCHAR(100) NOT NULL,
    record_id VARCHAR(255) NOT NULL,
    action VARCHAR(20) NOT NULL CHECK (action IN ('INSERT', 'UPDATE', 'DELETE')),
    old_values JSONB,
    new_values JSONB,
    changed_by UUID,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Insert default user roles if they don't exist
INSERT INTO user_roles (name, description, permissions) VALUES
    ('admin', 'System Administrator', '{"all": true}'),
    ('operator', 'System Operator', '{"read": true, "write": true}'),
    ('user', 'Regular User', '{"read": true}')
ON CONFLICT (name) DO NOTHING;

-- Enable RLS on all tables
ALTER TABLE pricing_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE role_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_activity_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_change_logs ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for pricing_rules
CREATE POLICY "Admin can manage pricing rules" ON pricing_rules
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM role_assignments ra
            JOIN user_roles ur ON ra.role_id = ur.id
            WHERE ra.user_id = auth.uid() AND ur.name = 'admin'
        )
    );

-- Create RLS policies for user_roles
CREATE POLICY "Admin can manage user roles" ON user_roles
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM role_assignments ra
            JOIN user_roles ur ON ra.role_id = ur.id
            WHERE ra.user_id = auth.uid() AND ur.name = 'admin'
        )
    );

-- Create RLS policies for role_assignments
CREATE POLICY "Admin can manage role assignments" ON role_assignments
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM role_assignments ra
            JOIN user_roles ur ON ra.role_id = ur.id
            WHERE ra.user_id = auth.uid() AND ur.name = 'admin'
        )
    );

-- Create RLS policies for admin_activity_logs
CREATE POLICY "Admin can view activity logs" ON admin_activity_logs
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM role_assignments ra
            JOIN user_roles ur ON ra.role_id = ur.id
            WHERE ra.user_id = auth.uid() AND ur.name = 'admin'
        )
    );

-- Create RLS policies for product_change_logs
CREATE POLICY "Admin can view change logs" ON product_change_logs
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM role_assignments ra
            JOIN user_roles ur ON ra.role_id = ur.id
            WHERE ra.user_id = auth.uid() AND ur.name = 'admin'
        )
    );

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_pricing_rules_active ON pricing_rules(active);
CREATE INDEX IF NOT EXISTS idx_pricing_rules_valid_dates ON pricing_rules(valid_from, valid_until);
CREATE INDEX IF NOT EXISTS idx_role_assignments_user_id ON role_assignments(user_id);
CREATE INDEX IF NOT EXISTS idx_role_assignments_role_id ON role_assignments(role_id);
CREATE INDEX IF NOT EXISTS idx_admin_activity_logs_user_id ON admin_activity_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_admin_activity_logs_created_at ON admin_activity_logs(created_at);
CREATE INDEX IF NOT EXISTS idx_product_change_logs_table_record ON product_change_logs(table_name, record_id);
CREATE INDEX IF NOT EXISTS idx_product_change_logs_created_at ON product_change_logs(created_at);
