import { createServerClient } from "@supabase/ssr"
import { NextResponse } from "next/server"

export async function GET() {
  try {
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
      return NextResponse.json(
        {
          valid: false,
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

    // Try to access a table that would normally be protected by RLS
    const { data, error } = await supabase.from("orders").select("id").limit(1)

    if (error) {
      return NextResponse.json({
        valid: false,
        error: error.message,
        code: error.code,
        hint: "Service role key may not have correct permissions",
      })
    }

    return NextResponse.json({
      valid: true,
      message: "Service role key is valid and can bypass RLS",
      canAccessOrders: true,
    })
  } catch (error) {
    return NextResponse.json(
      {
        valid: false,
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}
