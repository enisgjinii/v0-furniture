-- Create RPC function to get all orders for admin
CREATE OR REPLACE FUNCTION get_all_orders_for_admin()
RETURNS TABLE (
    id uuid,
    customer_name text,
    email text,
    phone text,
    status text,
    total numeric,
    created_at timestamptz,
    updated_at timestamptz,
    furniture_type text,
    dimensions jsonb,
    materials jsonb,
    address text,
    notes text,
    priority text,
    production_status text,
    assigned_to uuid
) 
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    -- Check if user has admin role
    IF NOT EXISTS (
        SELECT 1 FROM user_role_assignments ura
        JOIN user_roles ur ON ura.role_id = ur.id
        WHERE ura.user_id = auth.uid() AND ur.name = 'admin'
    ) THEN
        RAISE EXCEPTION 'Access denied: Admin role required';
    END IF;

    RETURN QUERY
    SELECT 
        o.id,
        o.customer_name,
        o.email,
        o.phone,
        o.status,
        o.total,
        o.created_at,
        o.updated_at,
        o.furniture_type,
        o.dimensions,
        o.materials,
        o.address,
        o.notes,
        o.priority,
        o.production_status,
        o.assigned_to
    FROM orders o
    ORDER BY o.created_at DESC;
END;
$$;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION get_all_orders_for_admin() TO authenticated;
