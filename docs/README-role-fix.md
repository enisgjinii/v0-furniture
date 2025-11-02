# Role Management System Fix

This guide helps you fix the infinite recursion errors in the role management system.

## Problem

The role management system is experiencing these errors:
- `Error checking user role: {}`
- `Error getting users with roles: {}`
- `infinite recursion detected in policy for relation "user_roles"`

These are caused by database policies that reference each other in a circular manner.

## Solution

We've provided multiple ways to fix this:

### Option 1: Via SQL Editor in Supabase Dashboard

1. Log in to your Supabase dashboard
2. Go to the SQL Editor
3. Copy the contents of `sql/fix_role_policies.sql`
4. Run the SQL to update the policies

### Option 2: Using the Custom Script

1. Make sure your `.env.local` file has the Supabase URL and service role key:
   \`\`\`
   NEXT_PUBLIC_SUPABASE_URL=https://your-project-url.supabase.co
   SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
   \`\`\`

2. Run the fix script:
   \`\`\`bash
   npm run fix-roles
   \`\`\`

### Option 3: Using Supabase Migrations

If you have the Supabase CLI installed:

1. Run:
   \`\`\`bash
   npm run fix-roles-direct
   \`\`\`

## What This Fixes

The SQL fix:

1. Drops and recreates the problematic policies that were causing infinite recursion
2. Implements direct checks instead of using functions that could cause recursion
3. Updates the `user_has_role` function to avoid circular references
4. Maintains backward compatibility with legacy admin flags

After applying the fix, the role management system will work properly, and you should no longer see the error messages.
