// scripts/apply-migration.js
const { createClient } = require("@supabase/supabase-js")

async function applyMigration() {
  // Use environment variables directly (available in deployment)
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl || !supabaseServiceKey) {
    console.error("Missing Supabase credentials.")
    console.log("NEXT_PUBLIC_SUPABASE_URL:", supabaseUrl ? "Present" : "Missing")
    console.log("SUPABASE_SERVICE_ROLE_KEY:", supabaseServiceKey ? "Present" : "Missing")
    process.exit(1)
  }

  const supabase = createClient(supabaseUrl, supabaseServiceKey)

  // Simple migration SQL - create basic tables if they don't exist
  const migrationSQL = `
    -- Create furniture_configurations table if it doesn't exist
    CREATE TABLE IF NOT EXISTS furniture_configurations (
      id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
      user_id UUID REFERENCES auth.users(id),
      name TEXT NOT NULL,
      configuration JSONB NOT NULL,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    );

    -- Enable RLS
    ALTER TABLE furniture_configurations ENABLE ROW LEVEL SECURITY;

    -- Create policies
    DROP POLICY IF EXISTS "Users can view their own configurations" ON furniture_configurations;
    CREATE POLICY "Users can view their own configurations" 
    ON furniture_configurations 
    FOR SELECT 
    USING (auth.uid() = user_id);

    DROP POLICY IF EXISTS "Users can insert their own configurations" ON furniture_configurations;
    CREATE POLICY "Users can insert their own configurations" 
    ON furniture_configurations 
    FOR INSERT 
    WITH CHECK (auth.uid() = user_id);

    DROP POLICY IF EXISTS "Users can update their own configurations" ON furniture_configurations;
    CREATE POLICY "Users can update their own configurations" 
    ON furniture_configurations 
    FOR UPDATE 
    USING (auth.uid() = user_id);

    DROP POLICY IF EXISTS "Users can delete their own configurations" ON furniture_configurations;
    CREATE POLICY "Users can delete their own configurations" 
    ON furniture_configurations 
    FOR DELETE 
    USING (auth.uid() = user_id);
  `

  try {
    console.log("Applying basic migration...")
    const { error } = await supabase.rpc("exec", { sql: migrationSQL })

    if (error) {
      console.error("Error applying migration:", error)
      // Don't exit with error in production, just log it
      console.log("Migration failed, but continuing...")
    } else {
      console.log("Migration applied successfully.")
    }
  } catch (error) {
    console.error("Error applying migration:", error)
    console.log("Migration failed, but continuing...")
  }
}

// Only run if called directly
if (require.main === module) {
  applyMigration()
}

module.exports = { applyMigration }
