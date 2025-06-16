#!/usr/bin/env node

console.log("🔍 Verifying build configuration...")

// Check environment variables
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

console.log("\n📋 Environment Check:")
console.log(`- NEXT_PUBLIC_SUPABASE_URL: ${supabaseUrl ? "✅ Set" : "❌ Missing"}`)
console.log(`- NEXT_PUBLIC_SUPABASE_ANON_KEY: ${supabaseKey ? "✅ Set" : "❌ Missing"}`)

if (!supabaseUrl || !supabaseKey) {
  console.log("\n❌ CRITICAL: Supabase environment variables are missing!")
  console.log("🔧 Required for deployment:")
  console.log("   - NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url")
  console.log("   - NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key")
  console.log("\n📚 Without these variables:")
  console.log("   - User authentication will not work")
  console.log("   - Data persistence will be disabled")
  console.log("   - Admin features will be unavailable")
  console.log("   - Only basic 3D builder will function")

  if (process.env.NODE_ENV === "production") {
    console.log("\n🚨 Production deployment requires Supabase configuration!")
    process.exit(1)
  }
} else {
  console.log("\n✅ Supabase configured - full functionality available")
}

// Check Node.js version
const nodeVersion = process.version
const majorVersion = Number.parseInt(nodeVersion.slice(1).split(".")[0])

console.log(`\n🟢 Node.js version: ${nodeVersion}`)
if (majorVersion < 18) {
  console.log("⚠️  Warning: Node.js 18+ is recommended")
} else {
  console.log("✅ Node.js version is compatible")
}

console.log("\n🚀 Build verification complete!")

if (supabaseUrl && supabaseKey) {
  console.log("📦 Ready for full production deployment")
} else {
  console.log("📦 Ready for limited deployment (3D builder only)")
}

process.exit(0)
