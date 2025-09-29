import { NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

export async function GET() {
  try {
    const supabaseUrl = process.env.SUPABASE_URL
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

    if (!supabaseUrl || !serviceRoleKey) {
      return NextResponse.json({
        exists: false,
        error: "Missing Supabase credentials",
      })
    }

    const supabase = createClient(supabaseUrl, serviceRoleKey)

    // Check if orders table exists and get count
    const { data, error, count } = await supabase
      .from("orders")
      .select("id, customer_name, status, total, created_at", { count: "exact" })
      .limit(1)

    if (error) {
      return NextResponse.json({
        exists: false,
        error: error.message,
        code: error.code,
      })
    }

    return NextResponse.json({
      exists: true,
      count: count || 0,
      sample: data && data.length > 0 ? data[0] : null,
    })
  } catch (error) {
    return NextResponse.json({
      exists: false,
      error: error instanceof Error ? error.message : "Unknown error",
    })
  }
}
