import { createServerClient } from "@supabase/ssr"
import { NextResponse } from "next/server"

export async function GET() {
  try {
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
      return NextResponse.json(
        {
          exists: false,
          error: "Missing environment variables",
        },
        { status: 500 },
      )
    }

    const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
      cookies: {
        get() {
          return undefined
        },
        set() {},
        remove() {},
      },
    })

    // Check if orders table exists and get count
    const { data, error, count } = await supabase.from("orders").select("id", { count: "exact", head: false }).limit(1)

    if (error) {
      return NextResponse.json({
        exists: false,
        error: error.message,
        code: error.code,
        hint: error.hint,
      })
    }

    // Try to get actual count
    const { count: totalCount } = await supabase.from("orders").select("*", { count: "exact", head: true })

    return NextResponse.json({
      exists: true,
      count: totalCount || 0,
      message: "Orders table exists and is accessible",
    })
  } catch (error) {
    return NextResponse.json(
      {
        exists: false,
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}
