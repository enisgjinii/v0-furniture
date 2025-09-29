import { NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

export async function GET() {
  const startTime = Date.now()
  try {
    const supabaseUrl = process.env.SUPABASE_URL
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

    if (!supabaseUrl || !serviceRoleKey) {
      return NextResponse.json({
        connected: false,
        error: "Missing Supabase credentials",
      })
    }

    const supabase = createClient(supabaseUrl, serviceRoleKey)

    // Try a simple query to test connectivity
    const { error } = await supabase.from("orders").select("id").limit(1)

    const responseTime = Date.now() - startTime

    if (error) {
      return NextResponse.json({
        connected: false,
        error: error.message,
        url: supabaseUrl.substring(0, 30) + "...",
        responseTime,
      })
    }

    return NextResponse.json({
      connected: true,
      url: supabaseUrl.substring(0, 30) + "...",
      responseTime,
    })
  } catch (error) {
    return NextResponse.json({
      connected: false,
      error: error instanceof Error ? error.message : "Unknown error",
      responseTime: Date.now() - startTime,
    })
  }
}
