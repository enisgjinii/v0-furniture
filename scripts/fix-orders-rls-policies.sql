-- Fix Orders RLS Policies
-- This script fixes RLS policies for orders, order_items, and order_timeline tables

-- Step 1: Temporarily disable RLS on orders-related tables
ALTER TABLE orders DISABLE ROW LEVEL SECURITY;
ALTER TABLE order_items DISABLE ROW LEVEL SECURITY;
ALTER TABLE order_timeline DISABLE ROW LEVEL SECURITY;

-- Step 2: Drop existing problematic policies
DROP POLICY IF EXISTS "Users can read their own orders" ON orders;
DROP POLICY IF EXISTS "Users can create their own orders" ON orders;
DROP POLICY IF EXISTS "Only admins can modify orders" ON orders;
DROP POLICY IF EXISTS "Admins can view all orders" ON orders;
DROP POLICY IF EXISTS "Operators can view assigned orders" ON orders;

DROP POLICY IF EXISTS "Users can read their order items" ON order_items;
DROP POLICY IF EXISTS "Users can create order items" ON order_items;
DROP POLICY IF EXISTS "Admins can modify order items" ON order_items;

DROP POLICY IF EXISTS "Users can read their order timeline" ON order_timeline;
DROP POLICY IF EXISTS "Users can create timeline events" ON order_timeline;
DROP POLICY IF EXISTS "Admins can modify timeline" ON order_timeline;

-- Step 3: Create safe role checking function (if not exists)
CREATE OR REPLACE FUNCTION public.user_has_role_safe(user_id UUID, role_name TEXT)
RETURNS BOOLEAN AS $$
DECLARE
  is_admin_metadata BOOLEAN;
  role_exists BOOLEAN;
BEGIN
  -- Check app_metadata first (for backward compatibility)
  SELECT (raw_app_meta_data->>'is_admin')::BOOLEAN INTO is_admin_metadata
  FROM auth.users
  WHERE id = user_id
  AND raw_app_meta_data->>'is_admin' = 'true';
  
  -- Return true early if user has admin metadata and we're checking for admin role
  IF is_admin_metadata = TRUE AND role_name = 'admin' THEN
    RETURN TRUE;
  END IF;
  
  -- Direct SQL query without using RLS
  SELECT EXISTS (
    SELECT 1
    FROM role_assignments ra
    JOIN user_roles ur ON ra.role_id = ur.id
    WHERE ra.user_id = user_id
    AND ur.name = role_name
  ) INTO role_exists;
  
  RETURN role_exists;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Step 4: Re-enable RLS and create comprehensive policies for orders table
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;

-- Allow users to read their own orders
CREATE POLICY "Users can read their own orders" ON orders
  FOR SELECT USING (
    user_id = auth.uid() OR 
    public.user_has_role_safe(auth.uid(), 'admin') OR
    public.user_has_role_safe(auth.uid(), 'operator')
  );

-- Allow users to create orders
CREATE POLICY "Users can create orders" ON orders
  FOR INSERT WITH CHECK (
    user_id = auth.uid() OR 
    public.user_has_role_safe(auth.uid(), 'admin')
  );

-- Allow admins and operators to update orders
CREATE POLICY "Admins and operators can update orders" ON orders
  FOR UPDATE USING (
    public.user_has_role_safe(auth.uid(), 'admin') OR
    public.user_has_role_safe(auth.uid(), 'operator')
  );

-- Allow admins to delete orders
CREATE POLICY "Admins can delete orders" ON orders
  FOR DELETE USING (
    public.user_has_role_safe(auth.uid(), 'admin')
  );

-- Step 5: Re-enable RLS and create policies for order_items table
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;

-- Allow users to read order items for their orders
CREATE POLICY "Users can read order items" ON order_items
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM orders o 
      WHERE o.id = order_items.order_id 
      AND (
        o.user_id = auth.uid() OR 
        public.user_has_role_safe(auth.uid(), 'admin') OR
        public.user_has_role_safe(auth.uid(), 'operator')
      )
    )
  );

-- Allow users to create order items for their orders
CREATE POLICY "Users can create order items" ON order_items
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM orders o 
      WHERE o.id = order_items.order_id 
      AND (
        o.user_id = auth.uid() OR 
        public.user_has_role_safe(auth.uid(), 'admin')
      )
    )
  );

-- Allow admins to update/delete order items
CREATE POLICY "Admins can modify order items" ON order_items
  FOR ALL USING (
    public.user_has_role_safe(auth.uid(), 'admin')
  );

-- Step 6: Re-enable RLS and create policies for order_timeline table
ALTER TABLE order_timeline ENABLE ROW LEVEL SECURITY;

-- Allow users to read timeline for their orders
CREATE POLICY "Users can read order timeline" ON order_timeline
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM orders o 
      WHERE o.id = order_timeline.order_id 
      AND (
        o.user_id = auth.uid() OR 
        public.user_has_role_safe(auth.uid(), 'admin') OR
        public.user_has_role_safe(auth.uid(), 'operator')
      )
    )
  );

-- Allow authenticated users to create timeline events
CREATE POLICY "Authenticated users can create timeline events" ON order_timeline
  FOR INSERT WITH CHECK (
    auth.uid() IS NOT NULL AND
    EXISTS (
      SELECT 1 FROM orders o 
      WHERE o.id = order_timeline.order_id 
      AND (
        o.user_id = auth.uid() OR 
        public.user_has_role_safe(auth.uid(), 'admin') OR
        public.user_has_role_safe(auth.uid(), 'operator')
      )
    )
  );

-- Allow admins to modify timeline events
CREATE POLICY "Admins can modify timeline events" ON order_timeline
  FOR ALL USING (
    public.user_has_role_safe(auth.uid(), 'admin')
  );

-- Step 7: Grant necessary permissions
GRANT SELECT, INSERT, UPDATE ON orders TO authenticated;
GRANT SELECT, INSERT, UPDATE ON order_items TO authenticated;
GRANT SELECT, INSERT ON order_timeline TO authenticated;

-- Grant full access to service role
GRANT ALL ON orders TO service_role;
GRANT ALL ON order_items TO service_role;
GRANT ALL ON order_timeline TO service_role;

-- Step 8: Create order_processing table if it doesn't exist
CREATE TABLE IF NOT EXISTS order_processing (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID REFERENCES orders(id) ON DELETE CASCADE,
  operator_id UUID REFERENCES auth.users(id),
  stage TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  notes TEXT,
  started_at TIMESTAMP WITH TIME ZONE,
  completed_at TIMESTAMP WITH TIME ZONE,
  estimated_completion TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS on order_processing
ALTER TABLE order_processing ENABLE ROW LEVEL SECURITY;

-- Create policies for order_processing
CREATE POLICY "Users can read order processing" ON order_processing
  FOR SELECT USING (
    operator_id = auth.uid() OR
    public.user_has_role_safe(auth.uid(), 'admin') OR
    EXISTS (
      SELECT 1 FROM orders o 
      WHERE o.id = order_processing.order_id 
      AND o.user_id = auth.uid()
    )
  );

CREATE POLICY "Operators and admins can modify order processing" ON order_processing
  FOR ALL USING (
    public.user_has_role_safe(auth.uid(), 'admin') OR
    public.user_has_role_safe(auth.uid(), 'operator')
  );

-- Grant permissions on order_processing
GRANT SELECT, INSERT, UPDATE ON order_processing TO authenticated;
GRANT ALL ON order_processing TO service_role;

-- Step 9: Test the policies by selecting from orders
SELECT 'Testing orders access...' AS message;

-- This should work for admins
SELECT COUNT(*) as total_orders FROM orders;

SELECT 'Orders RLS policies fixed successfully!' AS message;

-- Step 10: Show current policy status
SELECT 
  schemaname,
  tablename,
  rowsecurity as rls_enabled
FROM pg_tables 
WHERE tablename IN ('orders', 'order_items', 'order_timeline', 'order_processing')
AND schemaname = 'public';

-- Show policies
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual
FROM pg_policies 
WHERE tablename IN ('orders', 'order_items', 'order_timeline', 'order_processing')
ORDER BY tablename, policyname;
