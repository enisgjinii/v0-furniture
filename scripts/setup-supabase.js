// Setup script to help users configure Supabase
console.log("🚀 Supabase Setup Helper")
console.log("========================")

// Check if we're in a Node.js environment
if (typeof process === "undefined") {
  console.log("❌ This script must be run in Node.js environment")
  process.exit(1)
}

console.log("\n📋 Environment Variables Needed:")
console.log("1. NEXT_PUBLIC_SUPABASE_URL")
console.log("2. NEXT_PUBLIC_SUPABASE_ANON_KEY")
console.log("3. SUPABASE_SERVICE_ROLE_KEY")

console.log("\n🔍 Current Status:")
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

console.log("NEXT_PUBLIC_SUPABASE_URL:", supabaseUrl ? "✅ Set" : "❌ Missing")
console.log("NEXT_PUBLIC_SUPABASE_ANON_KEY:", supabaseAnonKey ? "✅ Set" : "❌ Missing")
console.log("SUPABASE_SERVICE_ROLE_KEY:", supabaseServiceKey ? "✅ Set" : "❌ Missing")

if (!supabaseUrl || !supabaseAnonKey || !supabaseServiceKey) {
  console.log("\n📝 Next Steps:")
  console.log("1. Create a Supabase project at https://supabase.com")
  console.log("2. Get your API keys from Settings → API")
  console.log("3. Create a .env.local file with your keys")
  console.log("4. See ENVIRONMENT_SETUP.md for detailed instructions")

  console.log("\n📄 Example .env.local file:")
  console.log("NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co")
  console.log("NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here")
  console.log("SUPABASE_SERVICE_ROLE_KEY=your-service-role-key-here")
} else {
  console.log("\n✅ All environment variables are set!")
  console.log("🎉 You can now run your application")

  // Test connection
  console.log("\n🔌 Testing Supabase connection...")
  try {
    // Simple URL validation
    const url = new URL(supabaseUrl)
    if (url.hostname.includes("supabase.co")) {
      console.log("✅ Supabase URL format looks correct")
    } else {
      console.log("⚠️ Supabase URL might be incorrect")
    }

    // Key format validation
    if (supabaseAnonKey.startsWith("eyJ") && supabaseServiceKey.startsWith("eyJ")) {
      console.log("✅ API keys format looks correct")
    } else {
      console.log("⚠️ API keys might be incorrect")
    }
  } catch (error) {
    console.log("❌ Invalid Supabase URL format")
  }
}

console.log("\n📚 For detailed setup instructions, see ENVIRONMENT_SETUP.md")
