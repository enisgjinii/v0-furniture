-- Drop existing tables if they exist to recreate with correct schema
DROP TABLE IF EXISTS public.edge_options CASCADE;
DROP TABLE IF EXISTS public.user_roles CASCADE;

-- Drop existing functions to recreate them
DROP FUNCTION IF EXISTS public.is_admin_user(uuid) CASCADE;
DROP FUNCTION IF EXISTS public.is_admin(uuid) CASCADE;
DROP FUNCTION IF EXISTS public.get_user_role(uuid) CASCADE;
DROP FUNCTION IF EXISTS public.user_has_role(uuid, text) CASCADE;
DROP FUNCTION IF EXISTS public.handle_updated_at() CASCADE;

-- Create user_roles table first (since edge_options references it)
CREATE TABLE public.user_roles (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id uuid NOT NULL,
    role text NOT NULL CHECK (role IN ('admin', 'operator', 'user')),
    active boolean DEFAULT true,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    UNIQUE(user_id, role)
);

-- Create edge_options table with correct schema
CREATE TABLE public.edge_options (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    name text NOT NULL,
    description text,
    material_type text NOT NULL,
    color text NOT NULL,
    finish text,
    thickness numeric(4,2) NOT NULL CHECK (thickness > 0),
    price_per_meter numeric(10,2) NOT NULL CHECK (price_per_meter >= 0),
    active boolean DEFAULT true,
    compatible_materials text[] DEFAULT '{}',
    material_id text,
    created_by uuid,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);

-- Create indexes for better performance
CREATE INDEX idx_edge_options_active ON public.edge_options(active);
CREATE INDEX idx_edge_options_material_type ON public.edge_options(material_type);
CREATE INDEX idx_edge_options_created_by ON public.edge_options(created_by);
CREATE INDEX idx_edge_options_created_at ON public.edge_options(created_at);

CREATE INDEX idx_user_roles_user_id ON public.user_roles(user_id);
CREATE INDEX idx_user_roles_role ON public.user_roles(role);
CREATE INDEX idx_user_roles_active ON public.user_roles(active);

-- Create role checking functions (non-recursive)
CREATE OR REPLACE FUNCTION public.is_admin_user(check_user_id uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
    SELECT EXISTS (
        SELECT 1 
        FROM public.user_roles 
        WHERE user_id = check_user_id 
        AND role = 'admin' 
        AND active = true
    );
$$;

CREATE OR REPLACE FUNCTION public.is_admin(check_user_id uuid DEFAULT auth.uid())
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
    SELECT public.is_admin_user(check_user_id);
$$;

CREATE OR REPLACE FUNCTION public.get_user_role(check_user_id uuid DEFAULT auth.uid())
RETURNS text
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
    SELECT COALESCE(
        (SELECT role 
         FROM public.user_roles 
         WHERE user_id = check_user_id AND active = true
         ORDER BY 
             CASE role
                 WHEN 'admin' THEN 1
                 WHEN 'operator' THEN 2
                 WHEN 'user' THEN 3
                 ELSE 4
             END
         LIMIT 1),
        'user'
    );
$$;

CREATE OR REPLACE FUNCTION public.user_has_role(check_user_id uuid, role_name text)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
    SELECT EXISTS (
        SELECT 1 
        FROM public.user_roles 
        WHERE user_id = check_user_id 
        AND role = role_name 
        AND active = true
    );
$$;

-- Create updated_at trigger function
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Enable RLS
ALTER TABLE public.edge_options ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for user_roles
CREATE POLICY "Users can view their own roles" ON public.user_roles
    FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Admins can manage all roles" ON public.user_roles
    FOR ALL USING (public.is_admin_user(auth.uid()));

-- Create RLS policies for edge_options
CREATE POLICY "Users can view active edge options" ON public.edge_options
    FOR SELECT USING (active = true);

CREATE POLICY "Admins can manage edge options" ON public.edge_options
    FOR ALL USING (public.is_admin_user(auth.uid()));

-- Create triggers for updated_at
CREATE TRIGGER set_edge_options_updated_at
    BEFORE UPDATE ON public.edge_options
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER set_user_roles_updated_at
    BEFORE UPDATE ON public.user_roles
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_updated_at();

-- Grant permissions on functions
GRANT EXECUTE ON FUNCTION public.is_admin_user(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_admin(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_user_role(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.user_has_role(uuid, text) TO authenticated;

-- Grant table permissions
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT SELECT ON public.user_roles TO authenticated;
GRANT SELECT ON public.edge_options TO authenticated;

-- Insert admin role for your specific user ID
INSERT INTO public.user_roles (user_id, role, active)
VALUES ('a4e79c1c-0386-43e2-92ca-105df9653b7d'::uuid, 'admin', true)
ON CONFLICT (user_id, role) DO UPDATE SET active = true;

-- Insert operator role for the same user
INSERT INTO public.user_roles (user_id, role, active)
VALUES ('a4e79c1c-0386-43e2-92ca-105df9653b7d'::uuid, 'operator', true)
ON CONFLICT (user_id, role) DO UPDATE SET active = true;

-- Insert user role for the same user
INSERT INTO public.user_roles (user_id, role, active)
VALUES ('a4e79c1c-0386-43e2-92ca-105df9653b7d'::uuid, 'user', true)
ON CONFLICT (user_id, role) DO UPDATE SET active = true;

-- Verify the setup
SELECT 'Tables created successfully' as status;
SELECT 'user_roles' as table_name, count(*) as record_count FROM public.user_roles;
SELECT 'edge_options' as table_name, count(*) as record_count FROM public.edge_options;

-- Show the roles assigned to your user
SELECT 
    'Your Role Assignments' as info_type,
    user_id,
    role,
    active,
    created_at
FROM public.user_roles 
WHERE user_id = 'a4e79c1c-0386-43e2-92ca-105df9653b7d'::uuid
ORDER BY role;
