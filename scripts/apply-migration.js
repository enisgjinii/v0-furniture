// scripts/apply-migration.js

const { createClient } = require("@supabase/supabase-js")
const fs = require("fs").promises
const path = require("path")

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

  const migrationsDir = path.join(__dirname, "../supabase/migrations")
  const files = await fs.readdir(migrationsDir)
  const sqlFiles = files.filter((file) => file.endsWith(".sql"))

  if (sqlFiles.length === 0) {
    console.log("No migration files found.")
    return
  }

  try {
    for (const file of sqlFiles) {
      const filePath = path.join(migrationsDir, file)
      const sql = await fs.readFile(filePath, "utf8")

      console.log(`Applying migration: ${file}`)
      const { error } = await supabase.rpc("run_sql", { sql })

      if (error) {
        console.error(`Error applying migration ${file}:`, error)
        process.exit(1)
      } else {
        console.log(`Migration ${file} applied successfully.`)
      }
    }

    console.log("All migrations applied successfully.")
  } catch (error) {
    console.error("Error reading or applying migrations:", error)
    process.exit(1)
  }
}

applyMigration()
