-- Enable RLS on categories table and create policies

-- Enable RLS
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Allow public read access to categories" ON categories;
DROP POLICY IF EXISTS "Allow service role full access to categories" ON categories;
DROP POLICY IF EXISTS "Allow authenticated users to manage categories" ON categories;

-- Policy 1: Allow anyone to read active categories (for public display)
CREATE POLICY "Allow public read access to categories"
ON categories
FOR SELECT
TO public
USING (true);

-- Policy 2: Allow service role full access (for admin operations via API)
CREATE POLICY "Allow service role full access to categories"
ON categories
FOR ALL
TO service_role
USING (true)
WITH CHECK (true);

-- Policy 3: Allow authenticated users to manage categories (for admin panel)
CREATE POLICY "Allow authenticated users to manage categories"
ON categories
FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);

-- Verify RLS is enabled
SELECT 
  schemaname,
  tablename,
  rowsecurity as rls_enabled
FROM pg_tables
WHERE tablename = 'categories';

-- Show all policies
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual,
  with_check
FROM pg_policies
WHERE tablename = 'categories';
