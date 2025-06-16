// Simple build-time environment check
console.log("🔍 Build-time environment check...")

const requiredVars = ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY"]

let allPresent = true

requiredVars.forEach((varName) => {
  const value = process.env[varName]
  if (value) {
    console.log(`✅ ${varName}: Present`)
  } else {
    console.log(`❌ ${varName}: Missing`)
    allPresent = false
  }
})

if (allPresent) {
  console.log("🎉 All required environment variables are present!")
} else {
  console.log("⚠️ Some environment variables are missing, but build will continue...")
}

// Don't fail the build, just warn
process.exit(0)
