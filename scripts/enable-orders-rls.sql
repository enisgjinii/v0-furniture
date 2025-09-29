-- Enable Row Level Security on orders table
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist (to avoid conflicts)
DROP POLICY IF EXISTS "Service role can do everything" ON orders;
DROP POLICY IF EXISTS "Authenticated users can view all orders" ON orders;
DROP POLICY IF EXISTS "Authenticated users can insert orders" ON orders;
DROP POLICY IF EXISTS "Authenticated users can update orders" ON orders;

-- Policy 1: Service role (used by your API) can do everything
-- This ensures your backend API can always access orders
CREATE POLICY "Service role can do everything"
ON orders
FOR ALL
TO service_role
USING (true)
WITH CHECK (true);

-- Policy 2: Authenticated users can view all orders
-- Adjust this based on your needs (e.g., users can only see their own orders)
CREATE POLICY "Authenticated users can view all orders"
ON orders
FOR SELECT
TO authenticated
USING (true);

-- Policy 3: Authenticated users can insert orders
CREATE POLICY "Authenticated users can insert orders"
ON orders
FOR INSERT
TO authenticated
WITH CHECK (true);

-- Policy 4: Authenticated users can update orders
-- You might want to restrict this to only allow updates to their own orders
CREATE POLICY "Authenticated users can update orders"
ON orders
FOR UPDATE
TO authenticated
USING (true)
WITH CHECK (true);

-- Verify RLS is enabled
SELECT tablename, rowsecurity 
FROM pg_tables 
WHERE schemaname = 'public' AND tablename = 'orders';

-- Show all policies on orders table
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
FROM pg_policies
WHERE tablename = 'orders';
