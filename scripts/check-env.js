// Enhanced environment check with better guidance
console.log("🔍 Checking environment variables for Supabase authentication...")

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

console.log("\n📋 Environment Variables Status:")
console.log("✓ NEXT_PUBLIC_SUPABASE_URL:", supabaseUrl ? "✅ Present" : "❌ Missing")
console.log("✓ NEXT_PUBLIC_SUPABASE_ANON_KEY:", supabaseAnonKey ? "✅ Present" : "❌ Missing")
console.log("✓ SUPABASE_SERVICE_ROLE_KEY:", supabaseServiceKey ? "✅ Present" : "❌ Missing")

if (supabaseUrl && supabaseAnonKey && supabaseServiceKey) {
  console.log("\n🎉 All required Supabase environment variables are present!")
  console.log("🚀 Your application should be ready to deploy.")

  // Additional validation
  try {
    const url = new URL(supabaseUrl)
    if (url.hostname.includes("supabase.co")) {
      console.log("✅ Supabase URL format looks correct")
    } else {
      console.log("⚠️ Supabase URL might be incorrect - should end with .supabase.co")
    }
  } catch (error) {
    console.log("❌ Invalid Supabase URL format")
  }

  if (supabaseAnonKey.startsWith("eyJ") && supabaseServiceKey.startsWith("eyJ")) {
    console.log("✅ API keys format looks correct")
  } else {
    console.log("⚠️ API keys should start with 'eyJ'")
  }
} else {
  console.log("\n❌ Missing required environment variables.")
  console.log("\n📝 Next Steps:")
  console.log("1. 🌐 Go to https://supabase.com and create a project")
  console.log("2. 🔑 Get your API keys from Settings → API")
  console.log("3. 📄 Create a .env.local file in your project root")
  console.log("4. 📚 See ENVIRONMENT_SETUP.md for detailed instructions")

  console.log("\n📄 Example .env.local file:")
  console.log("NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co")
  console.log("NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...")
  console.log("SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...")

  console.log("\n🔗 Helpful Links:")
  console.log("- Supabase Dashboard: https://supabase.com/dashboard")
  console.log("- Setup Guide: See ENVIRONMENT_SETUP.md in your project")
}
