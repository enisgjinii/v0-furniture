// Comprehensive Supabase setup verification
console.log("🔍 Verifying Supabase setup...")

// Check environment variables
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

console.log("\n📋 Environment Variables Status:")
console.log("✓ NEXT_PUBLIC_SUPABASE_URL:", supabaseUrl ? "✅ Present" : "❌ Missing")
console.log("✓ NEXT_PUBLIC_SUPABASE_ANON_KEY:", supabaseAnonKey ? "✅ Present" : "❌ Missing")
console.log("✓ SUPABASE_SERVICE_ROLE_KEY:", supabaseServiceKey ? "✅ Present" : "❌ Missing")

if (!supabaseUrl || !supabaseAnonKey) {
  console.log("\n❌ Environment variables not available in this environment")
  console.log("📝 This is normal for local development if you haven't set up .env.local")
  console.log("🚀 Your Vercel production deployment should have these variables")
  console.log("\n💡 To test locally, create a .env.local file with your Supabase credentials")
}

// Test connection
async function testConnection() {
  try {
    console.log("\n🔌 Testing Supabase connection...")

    // Use fetch to test the connection (works in both Node.js and browser)
    const response = await fetch(`${supabaseUrl}/rest/v1/`, {
      headers: {
        apikey: supabaseAnonKey,
        Authorization: `Bearer ${supabaseAnonKey}`,
      },
    })

    if (response.ok) {
    
      console.log("✅ Supabase connection successful!")
      console.log("🌐 URL:", supabaseUrl)
      console.log("🔑 API Key:", supabaseAnonKey.substring(0, 20) + "...")

      // Test specific table access
      await testTableAccess()
    } else {
      console.log("❌ Connection failed:", response.status, response.statusText)
    }
  } catch (error) {
    console.log("❌ Connection error:", error.message)
  }
}

async function testTableAccess() {
  console.log("\n📊 Testing table access...")

  const tables = ["patterns", "edge_options", "furniture_configurations", "orders"]

  for (const table of tables) {
    try {
      const response = await fetch(`${supabaseUrl}/rest/v1/${table}?select=count&head=true`, {
        headers: {
          apikey: supabaseAnonKey,
          Authorization: `Bearer ${supabaseAnonKey}`,
          Prefer: "count=exact",
        },
      })

      if (response.ok) {
        const count = response.headers.get("content-range")?.split("/")[1] || "0"
        console.log(`✅ ${table}: ${count} records`)
      } else {
        console.log(`❌ ${table}: ${response.status} ${response.statusText}`)
      }
    } catch (error) {
      console.log(`❌ ${table}: ${error.message}`)
    }
  }
}

// Run the test
testConnection()
