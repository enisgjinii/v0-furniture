-- Create user_access_view table for comprehensive user role management
-- This table provides a consolidated view of user access across different role systems

-- Drop the table if it exists (for clean setup)
DROP TABLE IF EXISTS "public"."user_access_view" CASCADE;

-- Create the user_access_view table
CREATE TABLE "public"."user_access_view" (
    "user_id" UUID NOT NULL PRIMARY KEY,
    "is_admin_metadata" BOOLEAN NOT NULL DEFAULT FALSE,
    "profile_role_ids" UUID[] DEFAULT NULL,
    "assigned_role_ids" UUID[] DEFAULT NULL,
    "has_admin_role" BOOLEAN NOT NULL DEFAULT FALSE,
    "created_at" TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    "updated_at" TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Add foreign key constraint to auth.users
ALTER TABLE "public"."user_access_view" 
ADD CONSTRAINT "user_access_view_user_id_fkey" 
FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;

-- Create indexes for better performance
CREATE INDEX "idx_user_access_view_admin_metadata" ON "public"."user_access_view"("is_admin_metadata");
CREATE INDEX "idx_user_access_view_has_admin_role" ON "public"."user_access_view"("has_admin_role");
CREATE INDEX "idx_user_access_view_profile_role_ids" ON "public"."user_access_view" USING GIN("profile_role_ids");
CREATE INDEX "idx_user_access_view_assigned_role_ids" ON "public"."user_access_view" USING GIN("assigned_role_ids");

-- Add RLS (Row Level Security)
ALTER TABLE "public"."user_access_view" ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "Users can view their own access info" ON "public"."user_access_view"
    FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Admins can view all user access info" ON "public"."user_access_view"
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM auth.users 
            WHERE id = auth.uid() 
            AND raw_app_meta_data->>'is_admin' = 'true'
        )
        OR EXISTS (
            SELECT 1 FROM role_assignments ra
            JOIN user_roles ur ON ra.role_id = ur.id
            WHERE ra.user_id = auth.uid() AND ur.name = 'admin'
        )
    );

-- Create trigger function to automatically update updated_at
CREATE OR REPLACE FUNCTION update_user_access_view_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger
CREATE TRIGGER trigger_update_user_access_view_updated_at
    BEFORE UPDATE ON "public"."user_access_view"
    FOR EACH ROW
    EXECUTE FUNCTION update_user_access_view_updated_at();

-- Grant permissions
GRANT SELECT ON "public"."user_access_view" TO authenticated;
GRANT INSERT, UPDATE, DELETE ON "public"."user_access_view" TO service_role;

-- Add comments for documentation
COMMENT ON TABLE "public"."user_access_view" IS 'Consolidated view of user access and role assignments across different systems';
COMMENT ON COLUMN "public"."user_access_view"."user_id" IS 'Reference to auth.users.id';
COMMENT ON COLUMN "public"."user_access_view"."is_admin_metadata" IS 'Whether user has admin flag in auth metadata';
COMMENT ON COLUMN "public"."user_access_view"."profile_role_ids" IS 'Array of role IDs from profiles table';
COMMENT ON COLUMN "public"."user_access_view"."assigned_role_ids" IS 'Array of role IDs from role_assignments table';
COMMENT ON COLUMN "public"."user_access_view"."has_admin_role" IS 'Whether user has admin role through any method';
