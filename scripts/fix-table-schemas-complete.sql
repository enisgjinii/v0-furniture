-- Fix all table schema inconsistencies

-- 1. Add missing columns to furniture_configurations
ALTER TABLE public.furniture_configurations 
ADD COLUMN IF NOT EXISTS is_public boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS created_by uuid REFERENCES auth.users(id);

-- 2. Fix patterns table - ensure all columns are consistent
ALTER TABLE public.patterns 
DROP COLUMN IF EXISTS active CASCADE,
ADD COLUMN IF NOT EXISTS material_id uuid REFERENCES public.materials(id);

-- Update patterns to use is_active consistently
UPDATE public.patterns SET is_active = COALESCE(active, true) WHERE active IS NOT NULL;

-- 3. Add missing audit fields to tables that need them
ALTER TABLE public.admin_activity_logs 
ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now();

ALTER TABLE public.pricing_rules 
ADD COLUMN IF NOT EXISTS created_by uuid REFERENCES auth.users(id);

ALTER TABLE public.product_change_logs 
ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT now();

-- 4. Fix hardware_placements table - add missing foreign key
ALTER TABLE public.hardware_placements 
DROP CONSTRAINT IF EXISTS hardware_placements_furniture_id_fkey,
ADD CONSTRAINT hardware_placements_furniture_id_fkey 
  FOREIGN KEY (furniture_id) REFERENCES public.furniture_configurations(id);

-- 5. Ensure all tables have proper RLS policies
ALTER TABLE public.admin_activity_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.edge_options ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.file_uploads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.furniture_configurations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gallery_projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hardware_components ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hardware_placements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.materials ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_processing ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_timeline ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.patterns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.plate_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pricing_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_change_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.role_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wood_materials ENABLE ROW LEVEL SECURITY;

-- 6. Create comprehensive RLS policies for all tables
-- Admin activity logs - only admins can access
DROP POLICY IF EXISTS "admin_activity_logs_admin_access" ON public.admin_activity_logs;
CREATE POLICY "admin_activity_logs_admin_access" ON public.admin_activity_logs
  FOR ALL USING (user_has_role_safe(auth.uid(), 'admin'));

-- Edge options - admins can manage, users can view active
DROP POLICY IF EXISTS "edge_options_admin_manage" ON public.edge_options;
DROP POLICY IF EXISTS "edge_options_user_view" ON public.edge_options;
CREATE POLICY "edge_options_admin_manage" ON public.edge_options
  FOR ALL USING (user_has_role_safe(auth.uid(), 'admin'));
CREATE POLICY "edge_options_user_view" ON public.edge_options
  FOR SELECT USING (active = true);

-- File uploads - users can manage their own, admins can manage all
DROP POLICY IF EXISTS "file_uploads_user_manage" ON public.file_uploads;
DROP POLICY IF EXISTS "file_uploads_admin_manage" ON public.file_uploads;
CREATE POLICY "file_uploads_user_manage" ON public.file_uploads
  FOR ALL USING (uploaded_by = auth.uid());
CREATE POLICY "file_uploads_admin_manage" ON public.file_uploads
  FOR ALL USING (user_has_role_safe(auth.uid(), 'admin'));

-- Furniture configurations - users can manage their own, public ones viewable
DROP POLICY IF EXISTS "furniture_configurations_user_manage" ON public.furniture_configurations;
DROP POLICY IF EXISTS "furniture_configurations_public_view" ON public.furniture_configurations;
CREATE POLICY "furniture_configurations_user_manage" ON public.furniture_configurations
  FOR ALL USING (user_id = auth.uid() OR user_has_role_safe(auth.uid(), 'admin'));
CREATE POLICY "furniture_configurations_public_view" ON public.furniture_configurations
  FOR SELECT USING (is_public = true);

-- Gallery projects - public ones viewable, users manage their own
DROP POLICY IF EXISTS "gallery_projects_public_view" ON public.gallery_projects;
DROP POLICY IF EXISTS "gallery_projects_user_manage" ON public.gallery_projects;
CREATE POLICY "gallery_projects_public_view" ON public.gallery_projects
  FOR SELECT USING (is_public = true);
CREATE POLICY "gallery_projects_user_manage" ON public.gallery_projects
  FOR ALL USING (created_by = auth.uid() OR user_has_role_safe(auth.uid(), 'admin'));

-- Hardware components - admins manage, users view active
DROP POLICY IF EXISTS "hardware_components_admin_manage" ON public.hardware_components;
DROP POLICY IF EXISTS "hardware_components_user_view" ON public.hardware_components;
CREATE POLICY "hardware_components_admin_manage" ON public.hardware_components
  FOR ALL USING (user_has_role_safe(auth.uid(), 'admin'));
CREATE POLICY "hardware_components_user_view" ON public.hardware_components
  FOR SELECT USING (is_active = true);

-- Hardware placements - users manage their own furniture
DROP POLICY IF EXISTS "hardware_placements_user_manage" ON public.hardware_placements;
CREATE POLICY "hardware_placements_user_manage" ON public.hardware_placements
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.furniture_configurations fc 
      WHERE fc.id = furniture_id AND (fc.user_id = auth.uid() OR user_has_role_safe(auth.uid(), 'admin'))
    )
  );

-- Materials - admins manage, users view active
DROP POLICY IF EXISTS "materials_admin_manage" ON public.materials;
DROP POLICY IF EXISTS "materials_user_view" ON public.materials;
CREATE POLICY "materials_admin_manage" ON public.materials
  FOR ALL USING (user_has_role_safe(auth.uid(), 'admin'));
CREATE POLICY "materials_user_view" ON public.materials
  FOR SELECT USING (is_active = true);

-- Orders - users manage their own, operators/admins manage all
DROP POLICY IF EXISTS "orders_user_manage" ON public.orders;
DROP POLICY IF EXISTS "orders_staff_manage" ON public.orders;
CREATE POLICY "orders_user_manage" ON public.orders
  FOR ALL USING (user_id = auth.uid());
CREATE POLICY "orders_staff_manage" ON public.orders
  FOR ALL USING (user_has_role_safe(auth.uid(), 'admin') OR user_has_role_safe(auth.uid(), 'operator'));

-- Order items - linked to order permissions
DROP POLICY IF EXISTS "order_items_manage" ON public.order_items;
CREATE POLICY "order_items_manage" ON public.order_items
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.orders o 
      WHERE o.id = order_id AND (
        o.user_id = auth.uid() OR 
        user_has_role_safe(auth.uid(), 'admin') OR 
        user_has_role_safe(auth.uid(), 'operator')
      )
    )
  );

-- Order processing - staff only
DROP POLICY IF EXISTS "order_processing_staff_manage" ON public.order_processing;
CREATE POLICY "order_processing_staff_manage" ON public.order_processing
  FOR ALL USING (user_has_role_safe(auth.uid(), 'admin') OR user_has_role_safe(auth.uid(), 'operator'));

-- Order timeline - linked to order permissions
DROP POLICY IF EXISTS "order_timeline_manage" ON public.order_timeline;
CREATE POLICY "order_timeline_manage" ON public.order_timeline
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.orders o 
      WHERE o.id = order_id AND (
        o.user_id = auth.uid() OR 
        user_has_role_safe(auth.uid(), 'admin') OR 
        user_has_role_safe(auth.uid(), 'operator')
      )
    )
  );

-- Patterns - admins manage, users view active
DROP POLICY IF EXISTS "patterns_admin_manage" ON public.patterns;
DROP POLICY IF EXISTS "patterns_user_view" ON public.patterns;
CREATE POLICY "patterns_admin_manage" ON public.patterns
  FOR ALL USING (user_has_role_safe(auth.uid(), 'admin'));
CREATE POLICY "patterns_user_view" ON public.patterns
  FOR SELECT USING (is_active = true);

-- Plate orders - users manage their own
DROP POLICY IF EXISTS "plate_orders_user_manage" ON public.plate_orders;
CREATE POLICY "plate_orders_user_manage" ON public.plate_orders
  FOR ALL USING (user_id = auth.uid() OR user_has_role_safe(auth.uid(), 'admin'));

-- Pricing rules - admins only
DROP POLICY IF EXISTS "pricing_rules_admin_manage" ON public.pricing_rules;
CREATE POLICY "pricing_rules_admin_manage" ON public.pricing_rules
  FOR ALL USING (user_has_role_safe(auth.uid(), 'admin'));

-- Product change logs - admins only
DROP POLICY IF EXISTS "product_change_logs_admin_view" ON public.product_change_logs;
CREATE POLICY "product_change_logs_admin_view" ON public.product_change_logs
  FOR SELECT USING (user_has_role_safe(auth.uid(), 'admin'));

-- Profiles - users manage their own
DROP POLICY IF EXISTS "profiles_user_manage" ON public.profiles;
CREATE POLICY "profiles_user_manage" ON public.profiles
  FOR ALL USING (id = auth.uid() OR user_has_role_safe(auth.uid(), 'admin'));

-- Role assignments - admins only
DROP POLICY IF EXISTS "role_assignments_admin_manage" ON public.role_assignments;
CREATE POLICY "role_assignments_admin_manage" ON public.role_assignments
  FOR ALL USING (user_has_role_safe(auth.uid(), 'admin'));

-- User roles - admins only
DROP POLICY IF EXISTS "user_roles_admin_manage" ON public.user_roles;
CREATE POLICY "user_roles_admin_manage" ON public.user_roles
  FOR ALL USING (user_has_role_safe(auth.uid(), 'admin'));

-- Wood materials - admins manage, users view active
DROP POLICY IF EXISTS "wood_materials_admin_manage" ON public.wood_materials;
DROP POLICY IF EXISTS "wood_materials_user_view" ON public.wood_materials;
CREATE POLICY "wood_materials_admin_manage" ON public.wood_materials
  FOR ALL USING (user_has_role_safe(auth.uid(), 'admin'));
CREATE POLICY "wood_materials_user_view" ON public.wood_materials
  FOR SELECT USING (active = true);

-- 7. Create updated_at triggers for all tables that need them
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Apply triggers to all tables with updated_at columns
DROP TRIGGER IF EXISTS update_edge_options_updated_at ON public.edge_options;
CREATE TRIGGER update_edge_options_updated_at 
  BEFORE UPDATE ON public.edge_options 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_furniture_configurations_updated_at ON public.furniture_configurations;
CREATE TRIGGER update_furniture_configurations_updated_at 
  BEFORE UPDATE ON public.furniture_configurations 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_gallery_projects_updated_at ON public.gallery_projects;
CREATE TRIGGER update_gallery_projects_updated_at 
  BEFORE UPDATE ON public.gallery_projects 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_hardware_components_updated_at ON public.hardware_components;
CREATE TRIGGER update_hardware_components_updated_at 
  BEFORE UPDATE ON public.hardware_components 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_hardware_placements_updated_at ON public.hardware_placements;
CREATE TRIGGER update_hardware_placements_updated_at 
  BEFORE UPDATE ON public.hardware_placements 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_materials_updated_at ON public.materials;
CREATE TRIGGER update_materials_updated_at 
  BEFORE UPDATE ON public.materials 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_orders_updated_at ON public.orders;
CREATE TRIGGER update_orders_updated_at 
  BEFORE UPDATE ON public.orders 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_patterns_updated_at ON public.patterns;
CREATE TRIGGER update_patterns_updated_at 
  BEFORE UPDATE ON public.patterns 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_plate_orders_updated_at ON public.plate_orders;
CREATE TRIGGER update_plate_orders_updated_at 
  BEFORE UPDATE ON public.plate_orders 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_pricing_rules_updated_at ON public.pricing_rules;
CREATE TRIGGER update_pricing_rules_updated_at 
  BEFORE UPDATE ON public.pricing_rules 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_profiles_updated_at ON public.profiles;
CREATE TRIGGER update_profiles_updated_at 
  BEFORE UPDATE ON public.profiles 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_wood_materials_updated_at ON public.wood_materials;
CREATE TRIGGER update_wood_materials_updated_at 
  BEFORE UPDATE ON public.wood_materials 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 8. Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_edge_options_active ON public.edge_options(active) WHERE active = true;
CREATE INDEX IF NOT EXISTS idx_edge_options_created_by ON public.edge_options(created_by);

CREATE INDEX IF NOT EXISTS idx_furniture_configurations_user_id ON public.furniture_configurations(user_id);
CREATE INDEX IF NOT EXISTS idx_furniture_configurations_is_public ON public.furniture_configurations(is_public) WHERE is_public = true;

CREATE INDEX IF NOT EXISTS idx_gallery_projects_is_public ON public.gallery_projects(is_public) WHERE is_public = true;
CREATE INDEX IF NOT EXISTS idx_gallery_projects_is_featured ON public.gallery_projects(is_featured) WHERE is_featured = true;

CREATE INDEX IF NOT EXISTS idx_hardware_components_active ON public.hardware_components(is_active) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_hardware_components_category ON public.hardware_components(hardware_category);

CREATE INDEX IF NOT EXISTS idx_materials_active ON public.materials(is_active) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_materials_category ON public.materials(material_category);

CREATE INDEX IF NOT EXISTS idx_orders_user_id ON public.orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON public.orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_assigned_to ON public.orders(assigned_to);

CREATE INDEX IF NOT EXISTS idx_patterns_active ON public.patterns(is_active) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_patterns_category ON public.patterns(pattern_category);

CREATE INDEX IF NOT EXISTS idx_wood_materials_active ON public.wood_materials(active) WHERE active = true;

-- Success message
SELECT 'All table schemas have been fixed and standardized!' as status;
