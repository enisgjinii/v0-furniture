-- Update Supabase tables: Create user_access_view and assign roles to dev@setles.si

-- Step 1: Create user_access_view table if it doesn't exist
CREATE TABLE IF NOT EXISTS "public"."user_access_view" (
    "user_id" UUID NOT NULL PRIMARY KEY,
    "is_admin_metadata" BOOLEAN NOT NULL DEFAULT FALSE,
    "profile_role_ids" UUID[] DEFAULT NULL,
    "assigned_role_ids" UUID[] DEFAULT NULL,
    "has_admin_role" BOOLEAN NOT NULL DEFAULT FALSE,
    "created_at" TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    "updated_at" TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Step 2: Add foreign key constraint if it doesn't exist
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'user_access_view_user_id_fkey'
    ) THEN
        ALTER TABLE "public"."user_access_view" 
        ADD CONSTRAINT "user_access_view_user_id_fkey" 
        FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;
    END IF;
END $$;

-- Step 3: Create indexes if they don't exist
CREATE INDEX IF NOT EXISTS "idx_user_access_view_admin_metadata" ON "public"."user_access_view"("is_admin_metadata");
CREATE INDEX IF NOT EXISTS "idx_user_access_view_has_admin_role" ON "public"."user_access_view"("has_admin_role");
CREATE INDEX IF NOT EXISTS "idx_user_access_view_profile_role_ids" ON "public"."user_access_view" USING GIN("profile_role_ids");
CREATE INDEX IF NOT EXISTS "idx_user_access_view_assigned_role_ids" ON "public"."user_access_view" USING GIN("assigned_role_ids");

-- Step 4: Enable RLS
ALTER TABLE "public"."user_access_view" ENABLE ROW LEVEL SECURITY;

-- Step 5: Create RLS policies (drop existing ones first to avoid conflicts)
DROP POLICY IF EXISTS "Users can view their own access info" ON "public"."user_access_view";
DROP POLICY IF EXISTS "Admins can view all user access info" ON "public"."user_access_view";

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

-- Step 6: Insert the provided user access view data
INSERT INTO "public"."user_access_view" ("user_id", "is_admin_metadata", "profile_role_ids", "assigned_role_ids", "has_admin_role") 
VALUES 
    ('3f90b3b8-261d-4abd-8acb-4df95a385d22', false, NULL, NULL, false),
    ('49f9f82b-0e09-4dfc-a443-a15adfcbe7db', false, NULL, NULL, false),
    ('5b1d4ebc-45b9-47f1-8a39-ebcce5b184d2', true, NULL, ARRAY['0a3e410c-a72a-47a7-b401-508e11fd7eb6','856ef9d7-a588-4abd-b3d2-c01423b00692']::UUID[], true),
    ('6a607adb-4f4a-4d7d-9e83-5fa917a94340', false, NULL, NULL, false),
    ('71935501-18c5-4f42-a42f-bff5447533f5', true, ARRAY['856ef9d7-a588-4abd-b3d2-c01423b00692']::UUID[], ARRAY['0a3e410c-a72a-47a7-b401-508e11fd7eb6']::UUID[], true),
    ('9715fb7e-243c-4613-9c20-95ea95ff17d8', false, NULL, NULL, false),
    ('b5ab4905-c138-45f7-ac82-2bfdc6fef264', false, ARRAY['0a3e410c-a72a-47a7-b401-508e11fd7eb6']::UUID[], ARRAY['0a3e410c-a72a-47a7-b401-508e11fd7eb6']::UUID[], false),
    ('b5c101c0-aa6f-4fce-a223-f7f015b7a5d2', true, ARRAY['6340d98d-38b6-4979-b6eb-b17dbea3cb44']::UUID[], ARRAY['0a3e410c-a72a-47a7-b401-508e11fd7eb6','6340d98d-38b6-4979-b6eb-b17dbea3cb44','856ef9d7-a588-4abd-b3d2-c01423b00692']::UUID[], true),
    ('bb60d18e-b1f4-4e5d-a1ed-8108982d6375', false, NULL, NULL, false),
    ('c176a997-5d37-4a57-92fc-232a91fd5438', false, ARRAY['0a3e410c-a72a-47a7-b401-508e11fd7eb6']::UUID[], ARRAY['0a3e410c-a72a-47a7-b401-508e11fd7eb6']::UUID[], false)
ON CONFLICT (user_id) DO UPDATE SET
    is_admin_metadata = EXCLUDED.is_admin_metadata,
    profile_role_ids = EXCLUDED.profile_role_ids,
    assigned_role_ids = EXCLUDED.assigned_role_ids,
    has_admin_role = EXCLUDED.has_admin_role,
    updated_at = NOW();
