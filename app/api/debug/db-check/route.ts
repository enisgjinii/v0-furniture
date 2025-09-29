import { createServerClient } from "@supabase/ssr"
import { NextResponse } from "next/server"

export async function GET() {
  try {
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
      return NextResponse.json(
        {
          connected: false,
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

    // Try a simple query
    const { data, error } = await supabase.from("orders").select("count", { count: "exact", head: true })

    if (error) {
      return NextResponse.json({
        connected: false,
        error: error.message,
        code: error.code,
        details: error.details,
      })
    }

    return NextResponse.json({
      connected: true,
      message: "Database connection successful",
    })
  } catch (error) {
    return NextResponse.json(
      {
        connected: false,
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}
