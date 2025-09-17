// Environment variable validation - strict mode, no fallbacks
export const ENV_CONFIG = {
  SUPABASE_URL:
    typeof window !== "undefined"
      ? window.location.origin.includes("localhost")
        ? process.env.NEXT_PUBLIC_SUPABASE_URL || ""
        : process.env.NEXT_PUBLIC_SUPABASE_URL || ""
      : process.env.NEXT_PUBLIC_SUPABASE_URL || "",
  SUPABASE_ANON_KEY:
    typeof window !== "undefined"
      ? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ""
      : process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "",
  NODE_ENV: process.env.NODE_ENV || "development",
} as const

export const isSupabaseConfigured = () => {
  const hasUrl = !!(ENV_CONFIG.SUPABASE_URL && ENV_CONFIG.SUPABASE_URL.length > 0)
  const hasKey = !!(ENV_CONFIG.SUPABASE_ANON_KEY && ENV_CONFIG.SUPABASE_ANON_KEY.length > 0)

  if (typeof window !== "undefined" && isDevelopment()) {
    console.log("[env-check] Supabase configuration check:", {
      hasUrl,
      hasKey,
      url: ENV_CONFIG.SUPABASE_URL ? "Set" : "Missing",
      key: ENV_CONFIG.SUPABASE_ANON_KEY ? "Set" : "Missing",
    })
  }

  return hasUrl && hasKey
}

export const isDevelopment = () => {
  return ENV_CONFIG.NODE_ENV === "development"
}

export const isProduction = () => {
  return ENV_CONFIG.NODE_ENV === "production"
}

// Log environment status (only in development)
if (typeof window === "undefined" && isDevelopment()) {
  console.log("🔧 Environment Check:")
  console.log("- Supabase URL:", ENV_CONFIG.SUPABASE_URL ? "✅ Set" : "❌ Missing")
  console.log("- Supabase Key:", ENV_CONFIG.SUPABASE_ANON_KEY ? "✅ Set" : "❌ Missing")
  console.log("- Environment:", ENV_CONFIG.NODE_ENV)

  if (!isSupabaseConfigured()) {
    console.log("❌ Supabase not configured - database features will be disabled")
    console.log("📋 Required environment variables:")
    console.log("   - NEXT_PUBLIC_SUPABASE_URL")
    console.log("   - NEXT_PUBLIC_SUPABASE_ANON_KEY")
  }
}

// Utility function to check if database features are available
export const isDatabaseAvailable = () => {
  return isSupabaseConfigured()
}

// Utility function to get configuration status
export const getConfigurationStatus = () => {
  return {
    supabaseConfigured: isSupabaseConfigured(),
    environment: ENV_CONFIG.NODE_ENV,
    databaseAvailable: isDatabaseAvailable(),
  }
}
