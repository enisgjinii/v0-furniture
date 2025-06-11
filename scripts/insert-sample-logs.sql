-- Insert sample admin activity logs
DO $$
DECLARE
    sample_user_id UUID;
    sample_role_id UUID;
    sample_pattern_id UUID;
BEGIN
    -- Get or create a sample user ID (using the first admin user or a dummy ID)
    SELECT ra.user_id INTO sample_user_id
    FROM role_assignments ra
    JOIN user_roles ur ON ra.role_id = ur.id
    WHERE ur.name = 'admin'
    LIMIT 1;
    
    -- If no admin user found, use a dummy UUID
    IF sample_user_id IS NULL THEN
        sample_user_id := gen_random_uuid();
    END IF;

    -- Insert sample admin activity logs
    INSERT INTO admin_activity_logs (user_id, action_type, entity_type, entity_id, details, created_at) VALUES
    (sample_user_id, 'CREATE', 'pricing_rule', gen_random_uuid()::text, '{"name": "Holiday Discount", "discount": "15%"}', NOW() - INTERVAL '2 hours'),
    (sample_user_id, 'UPDATE', 'user_role', gen_random_uuid()::text, '{"role": "operator", "permissions_updated": true}', NOW() - INTERVAL '1 hour'),
    (sample_user_id, 'DELETE', 'pattern', gen_random_uuid()::text, '{"name": "Old Pattern", "reason": "discontinued"}', NOW() - INTERVAL '30 minutes'),
    (sample_user_id, 'CREATE', 'user_role', gen_random_uuid()::text, '{"name": "supervisor", "description": "Supervisor role"}', NOW() - INTERVAL '15 minutes'),
    (sample_user_id, 'UPDATE', 'pricing_rule', gen_random_uuid()::text, '{"name": "Black Friday", "status": "activated"}', NOW() - INTERVAL '5 minutes');

    -- Insert sample product change logs
    INSERT INTO product_change_logs (table_name, record_id, action, old_values, new_values, changed_by, created_at) VALUES
    ('patterns', gen_random_uuid()::text, 'INSERT', NULL, '{"name": "Oak Wood", "category": "wood", "price_factor": 1.2}', sample_user_id, NOW() - INTERVAL '3 hours'),
    ('pricing_rules', gen_random_uuid()::text, 'UPDATE', '{"active": false}', '{"active": true}', sample_user_id, NOW() - INTERVAL '2 hours'),
    ('user_roles', gen_random_uuid()::text, 'INSERT', NULL, '{"name": "manager", "description": "Manager role"}', sample_user_id, NOW() - INTERVAL '1 hour'),
    ('patterns', gen_random_uuid()::text, 'UPDATE', '{"price_factor": 1.0}', '{"price_factor": 1.5}', sample_user_id, NOW() - INTERVAL '45 minutes'),
    ('pricing_rules', gen_random_uuid()::text, 'DELETE', '{"name": "Expired Rule", "active": false}', NULL, sample_user_id, NOW() - INTERVAL '20 minutes');

END $$;
