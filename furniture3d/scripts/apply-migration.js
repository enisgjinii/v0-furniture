const { createClient } = require("@supabase/supabase-js")
const fs = require("fs")
const path = require("path")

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

async function applyMigration(filePath) {
  try {
    const sqlContent = fs.readFileSync(filePath, "utf8")

    // Split the SQL content into individual statements by semicolons
    // This is a simple approach and might not work for all SQL scripts
    const statements = sqlContent
      .split(";")
      .map((stmt) => stmt.trim())
      .filter((stmt) => stmt.length > 0)

    console.log(`Applying migration with ${statements.length} statements...`)

    for (let i = 0; i < statements.length; i++) {
      const sql = statements[i] + ";"
      console.log(`Executing statement ${i + 1}/${statements.length}...`)

      const { error } = await supabase.rpc("exec_sql", { sql_query: sql })

      if (error) {
        console.error(`Error executing statement ${i + 1}:`, error)
      } else {
        console.log(`Statement ${i + 1} executed successfully.`)
      }
    }

    console.log("Migration completed!")
  } catch (error) {
    console.error("Failed to apply migration:", error)
  }
}

// Get the SQL file path from command line arguments
const sqlFile = process.argv[2]

if (!sqlFile) {
  console.error("Please provide the path to the SQL migration file.")
  console.error("Usage: node apply-migration.js path/to/migration.sql")
  process.exit(1)
}

const fullPath = path.resolve(sqlFile)

if (!fs.existsSync(fullPath)) {
  console.error(`Migration file not found: ${fullPath}`)
  process.exit(1)
}

console.log(`Applying migration from: ${fullPath}`)
applyMigration(fullPath)
