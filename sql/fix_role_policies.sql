-- Fix RLS policies for role management system
-- This script ensures proper access control for the furniture builder application

-- Drop existing policies to recreate them properly
DROP POLICY IF EXISTS "Users can view their own roles" ON public.user_roles;
DROP POLICY IF EXISTS "Admins can manage all roles" ON public.user_roles;
DROP POLICY IF EXISTS "Users can view active edge options" ON public.edge_options;
DROP POLICY IF EXISTS "Admins can manage edge options" ON public.edge_options;

-- Ensure RLS is enabled
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.edge_options ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for user_roles table
CREATE POLICY "Users can view their own roles" ON public.user_roles
    FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Admins can manage all roles" ON public.user_roles
    FOR ALL USING (public.is_admin_user(auth.uid()));

-- Create RLS policies for edge_options table
CREATE POLICY "Users can view active edge options" ON public.edge_options
    FOR SELECT USING (active = true);

CREATE POLICY "Admins can manage edge options" ON public.edge_options
    FOR ALL USING (public.is_admin_user(auth.uid()));

-- Grant necessary permissions
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT SELECT ON public.user_roles TO authenticated;
GRANT SELECT ON public.edge_options TO authenticated;

-- Ensure the current user has admin role
INSERT INTO public.user_roles (user_id, role, active)
VALUES (auth.uid(), 'admin', true)
ON CONFLICT (user_id, role) DO UPDATE SET active = true;

INSERT INTO public.user_roles (user_id, role, active)
VALUES (auth.uid(), 'operator', true)
ON CONFLICT (user_id, role) DO UPDATE SET active = true;

INSERT INTO public.user_roles (user_id, role, active)
VALUES (auth.uid(), 'user', true)
ON CONFLICT (user_id, role) DO UPDATE SET active = true;

-- Verify the setup
SELECT 'RLS Policies Setup Complete' as status;
SELECT 
    'Current user roles' as info_type,
    user_id,
    role,
    active
FROM public.user_roles 
WHERE user_id = auth.uid()
ORDER BY role;

SELECT 
    'Admin check result' as info_type,
    public.is_admin_user(auth.uid()) as is_admin;
