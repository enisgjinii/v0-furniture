// Client-side only exports to avoid pulling server dependencies into browser bundles
export { createClient } from "@/lib/supabase/client"

export type { Database } from "@/types/supabase"
