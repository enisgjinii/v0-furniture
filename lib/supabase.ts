import { createBrowserClient } from "@supabase/ssr"

export type { Database } from "@/types/supabase"

let clientInstance: ReturnType<typeof createBrowserClient> | null = null

export function createClient() {
  // Return existing client if already created
  if (clientInstance) {
    return clientInstance
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

  // Create and cache the client
  clientInstance = createBrowserClient(supabaseUrl, supabaseAnonKey)
  return clientInstance
}
