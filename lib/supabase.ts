import { createClient as createSupabaseClient } from "@supabase/supabase-js"

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

export const supabase = createSupabaseClient(supabaseUrl, supabaseAnonKey)

export function getSupabaseClient() {
  return supabase
}

// Named export for createClient
export function createClient() {
  return createSupabaseClient(supabaseUrl, supabaseAnonKey)
}

// Also export createClient as named export for compatibility

export default supabase
