import { NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

export async function GET() {
  try {
    const supabaseUrl = process.env.SUPABASE_URL
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

    if (!supabaseUrl || !serviceRoleKey) {
      return NextResponse.json({
        valid: false,
        error: "Service role key not configured",
      })
    }

    // Test if service role key can bypass RLS
    const supabase = createClient(supabaseUrl, serviceRoleKey)

    // Try to query orders table (should work even with RLS enabled)
    const { error } = await supabase.from("orders").select("id").limit(1)

    if (error) {
      return NextResponse.json({
        valid: false,
        error: error.message,
        keyLength: serviceRoleKey.length,
      })
    }

    return NextResponse.json({
      valid: true,
      keyLength: serviceRoleKey.length,
      canBypassRLS: true,
    })
  } catch (error) {
    return NextResponse.json({
      valid: false,
      error: error instanceof Error ? error.message : "Unknown error",
    })
  }
}
