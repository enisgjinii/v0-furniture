-- First, ensure the tables exist with proper structure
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

-- Create function to log admin activities
CREATE OR REPLACE FUNCTION log_admin_activity(
    p_user_id UUID,
    p_action_type VARCHAR(100),
    p_entity_type VARCHAR(100),
    p_entity_id VARCHAR(255),
    p_details JSONB DEFAULT '{}',
    p_ip_address INET DEFAULT NULL
) RETURNS UUID AS $$
DECLARE
    log_id UUID;
BEGIN
    INSERT INTO admin_activity_logs (
        user_id, action_type, entity_type, entity_id, details, ip_address
    ) VALUES (
        p_user_id, p_action_type, p_entity_type, p_entity_id, p_details, p_ip_address
    ) RETURNING id INTO log_id;
    
    RETURN log_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create function to log product changes
CREATE OR REPLACE FUNCTION log_product_change(
    p_table_name VARCHAR(100),
    p_record_id VARCHAR(255),
    p_action VARCHAR(20),
    p_old_values JSONB DEFAULT NULL,
    p_new_values JSONB DEFAULT NULL,
    p_changed_by UUID DEFAULT NULL
) RETURNS UUID AS $$
DECLARE
    log_id UUID;
BEGIN
    INSERT INTO product_change_logs (
        table_name, record_id, action, old_values, new_values, changed_by
    ) VALUES (
        p_table_name, p_record_id, p_action, p_old_values, p_new_values, COALESCE(p_changed_by, auth.uid())
    ) RETURNING id INTO log_id;
    
    RETURN log_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger function for automatic change logging
CREATE OR REPLACE FUNCTION trigger_log_changes() RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        PERFORM log_product_change(
            TG_TABLE_NAME::VARCHAR(100),
            NEW.id::VARCHAR(255),
            'INSERT',
            NULL,
            to_jsonb(NEW),
            auth.uid()
        );
        RETURN NEW;
    ELSIF TG_OP = 'UPDATE' THEN
        PERFORM log_product_change(
            TG_TABLE_NAME::VARCHAR(100),
            NEW.id::VARCHAR(255),
            'UPDATE',
            to_jsonb(OLD),
            to_jsonb(NEW),
            auth.uid()
        );
        RETURN NEW;
    ELSIF TG_OP = 'DELETE' THEN
        PERFORM log_product_change(
            TG_TABLE_NAME::VARCHAR(100),
            OLD.id::VARCHAR(255),
            'DELETE',
            to_jsonb(OLD),
            NULL,
            auth.uid()
        );
        RETURN OLD;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Add triggers to important tables
DROP TRIGGER IF EXISTS log_patterns_changes ON patterns;
CREATE TRIGGER log_patterns_changes
    AFTER INSERT OR UPDATE OR DELETE ON patterns
    FOR EACH ROW EXECUTE FUNCTION trigger_log_changes();

DROP TRIGGER IF EXISTS log_pricing_rules_changes ON pricing_rules;
CREATE TRIGGER log_pricing_rules_changes
    AFTER INSERT OR UPDATE OR DELETE ON pricing_rules
    FOR EACH ROW EXECUTE FUNCTION trigger_log_changes();

DROP TRIGGER IF EXISTS log_user_roles_changes ON user_roles;
CREATE TRIGGER log_user_roles_changes
    AFTER INSERT OR UPDATE OR DELETE ON user_roles
    FOR EACH ROW EXECUTE FUNCTION trigger_log_changes();

DROP TRIGGER IF EXISTS log_role_assignments_changes ON role_assignments;
CREATE TRIGGER log_role_assignments_changes
    AFTER INSERT OR UPDATE OR DELETE ON role_assignments
    FOR EACH ROW EXECUTE FUNCTION trigger_log_changes();

-- Add triggers to other important tables if they exist
DO $$
BEGIN
    -- Check if furniture_configurations table exists and add trigger
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'furniture_configurations') THEN
        DROP TRIGGER IF EXISTS log_furniture_configurations_changes ON furniture_configurations;
        CREATE TRIGGER log_furniture_configurations_changes
            AFTER INSERT OR UPDATE OR DELETE ON furniture_configurations
            FOR EACH ROW EXECUTE FUNCTION trigger_log_changes();
    END IF;

    -- Check if edge_options table exists and add trigger
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'edge_options') THEN
        DROP TRIGGER IF EXISTS log_edge_options_changes ON edge_options;
        CREATE TRIGGER log_edge_options_changes
            AFTER INSERT OR UPDATE OR DELETE ON edge_options
            FOR EACH ROW EXECUTE FUNCTION trigger_log_changes();
    END IF;

    -- Check if hardware_components table exists and add trigger
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'hardware_components') THEN
        DROP TRIGGER IF EXISTS log_hardware_components_changes ON hardware_components;
        CREATE TRIGGER log_hardware_components_changes
            AFTER INSERT OR UPDATE OR DELETE ON hardware_components
            FOR EACH ROW EXECUTE FUNCTION trigger_log_changes();
    END IF;
END $$;

-- Update RLS policies for the logging tables
ALTER TABLE admin_activity_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_change_logs ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Admin can view activity logs" ON admin_activity_logs;
DROP POLICY IF EXISTS "Admin can view change logs" ON product_change_logs;

-- Create simple, non-recursive policies
CREATE POLICY "Admin can view activity logs" ON admin_activity_logs
    FOR SELECT USING (
        auth.uid() IN (
            SELECT ra.user_id 
            FROM role_assignments ra 
            JOIN user_roles ur ON ra.role_id = ur.id 
            WHERE ur.name = 'admin'
        )
    );

CREATE POLICY "Admin can view change logs" ON product_change_logs
    FOR SELECT USING (
        auth.uid() IN (
            SELECT ra.user_id 
            FROM role_assignments ra 
            JOIN user_roles ur ON ra.role_id = ur.id 
            WHERE ur.name = 'admin'
        )
    );

-- Allow the logging functions to insert data
CREATE POLICY "System can insert activity logs" ON admin_activity_logs
    FOR INSERT WITH CHECK (true);

CREATE POLICY "System can insert change logs" ON product_change_logs
    FOR INSERT WITH CHECK (true);
