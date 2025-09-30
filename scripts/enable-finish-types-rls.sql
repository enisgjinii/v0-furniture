-- Enable RLS on finish_types table and create policies

-- Enable RLS
ALTER TABLE finish_types ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Allow public read access to finish_types" ON finish_types;
DROP POLICY IF EXISTS "Allow service role full access to finish_types" ON finish_types;
DROP POLICY IF EXISTS "Allow authenticated users to manage finish_types" ON finish_types;

-- Policy 1: Allow anyone to read finish types (for public display)
CREATE POLICY "Allow public read access to finish_types"
ON finish_types
FOR SELECT
TO public
USING (true);

-- Policy 2: Allow service role full access (for admin operations via API)
CREATE POLICY "Allow service role full access to finish_types"
ON finish_types
FOR ALL
TO service_role
USING (true)
WITH CHECK (true);

-- Policy 3: Allow authenticated users to manage finish types (for admin panel)
CREATE POLICY "Allow authenticated users to manage finish_types"
ON finish_types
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
WHERE tablename = 'finish_types';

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
WHERE tablename = 'finish_types';
