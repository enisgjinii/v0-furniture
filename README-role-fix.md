# Role Fix Explanation

This document explains the SQL script used to fix role-related policies in the Supabase database for the Furniture 3D application.

## Problem

The application uses Row Level Security (RLS) policies to control access to data based on user roles. Due to misconfigurations or updates, these policies might not be correctly applied, leading to unauthorized access or restricted functionality.

## Solution

The `fix_role_policies.sql` script aims to rectify these issues by:

1. **Ensuring Proper Role Setup:** Verifies that the necessary roles (`admin`, `operator`, `authenticated`) exist in the database.
2. **Updating RLS Policies:** Modifies or recreates RLS policies on key tables to enforce correct access control based on these roles.

## SQL Script Breakdown

Here's a breakdown of the key parts of the SQL script:

\`\`\`sql
-- Ensure the 'admin' role exists
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'admin') THEN
    CREATE ROLE admin;
  END IF;
END $$;

-- Ensure the 'operator' role exists
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'operator') THEN
    CREATE ROLE operator;
  END IF;
END $$;

-- Ensure the 'authenticated' role exists
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    CREATE ROLE authenticated;
  END IF;
END $$;
\`\`\`

This section ensures that the required roles are present in the database. If a role doesn't exist, it creates it.

\`\`\`sql
-- Update RLS policies for the 'furniture_configurations' table
ALTER TABLE public.furniture_configurations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Enable read access for all users" ON public.furniture_configurations;

CREATE POLICY "Enable read access for all users" ON public.furniture_configurations
AS PERMISSIVE FOR SELECT
TO authenticated
USING (true);

DROP POLICY IF EXISTS "Enable update for users based on user_id" ON public.furniture_configurations;

CREATE POLICY "Enable update for users based on user_id" ON public.furniture_configurations
AS PERMISSIVE FOR UPDATE
TO authenticated
USING ((auth.uid() = user_id));

DROP POLICY IF EXISTS "Enable delete for users based on user_id" ON public.furniture_configurations;

CREATE POLICY "Enable delete for users based on user_id" ON public.furniture_configurations
AS PERMISSIVE FOR DELETE
TO authenticated
USING ((auth.uid() = user_id));

DROP POLICY IF EXISTS "Enable insert for authenticated users" ON public.furniture_configurations;

CREATE POLICY "Enable insert for authenticated users" ON public.furniture_configurations
AS PERMISSIVE FOR INSERT
TO authenticated
WITH CHECK ((auth.uid() = user_id));
\`\`\`

This section updates the RLS policies for the `furniture_configurations` table. It first enables RLS, then drops any existing policies before creating new ones to ensure the correct access control:

- **"Enable read access for all users"**: Allows all authenticated users to read data.
- **"Enable update for users based on user_id"**: Allows users to update rows where the `user_id` matches their own ID.
- **"Enable delete for users based on user_id"**: Allows users to delete rows where the `user_id` matches their own ID.
- **"Enable insert for authenticated users"**: Allows authenticated users to insert new rows, ensuring that the `user_id` is set to their own ID.

Similar policies are applied to other tables like `patterns` and `wood_materials` to ensure consistent access control across the application.

## How to Apply the Fix

1. **Access Supabase SQL Editor:** Open the Supabase SQL editor in your project dashboard.
2. **Execute the Script:** Copy the contents of `fix_role_policies.sql` into the SQL editor and execute it.
3. **Verify the Policies:** After execution, verify that the RLS policies are correctly applied to the specified tables.

## Important Notes

- **Backup:** Before running any SQL script that modifies your database schema or policies, it's highly recommended to create a backup of your database.
- **Testing:** After applying the fix, thoroughly test the application to ensure that the roles and permissions are working as expected.
- **Customization:** Depending on your specific application requirements, you might need to customize the SQL script further.
