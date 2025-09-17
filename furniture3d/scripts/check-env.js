// Check environment variables directly (no file reading needed)
console.log("Checking environment variables for Supabase authentication...")

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

console.log("Environment Variables Status:")
console.log("✓ NEXT_PUBLIC_SUPABASE_URL:", supabaseUrl ? "Present" : "Missing")
console.log("✓ NEXT_PUBLIC_SUPABASE_ANON_KEY:", supabaseAnonKey ? "Present" : "Missing")
console.log("✓ SUPABASE_SERVICE_ROLE_KEY:", supabaseServiceKey ? "Present" : "Missing")

if (supabaseUrl && supabaseAnonKey) {
  console.log("\n✅ All required Supabase environment variables are present!")
  console.log("🚀 Your application should be ready to deploy.")
} else {
  console.log("\n❌ Missing required environment variables.")
  console.log("Please ensure these are set in your deployment environment.")
}
