import { createBrowserClient } from "@supabase/ssr"

let clientInstance: ReturnType<typeof createBrowserClient> | null = null

export function createClient() {
  // Return existing client if already created
  if (clientInstance) {
    return clientInstance
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

  // Debug logging in development
  if (process.env.NODE_ENV === "development") {
    console.log("[v0] Supabase client creation with environment variables:", {
      url: supabaseUrl ? "present" : "missing",
      key: supabaseAnonKey ? "present" : "missing",
    })
  }

  // Create and cache the client
  clientInstance = createBrowserClient(supabaseUrl, supabaseAnonKey)
  return clientInstance
}
