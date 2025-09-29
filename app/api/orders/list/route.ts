import { createServerClient } from "@supabase/ssr"
import { type NextRequest, NextResponse } from "next/server"

export async function GET(request: NextRequest) {
  try {
    console.log("[v0] GET /api/orders/list - Starting orders fetch")
    console.log("[v0] Environment check:")
    console.log("[v0] - NEXT_PUBLIC_SUPABASE_URL exists:", !!process.env.NEXT_PUBLIC_SUPABASE_URL)
    console.log("[v0] - SUPABASE_SERVICE_ROLE_KEY exists:", !!process.env.SUPABASE_SERVICE_ROLE_KEY)
    console.log(
      "[v0] - NEXT_PUBLIC_SUPABASE_URL value:",
      process.env.NEXT_PUBLIC_SUPABASE_URL?.substring(0, 30) + "...",
    )

    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
      console.error("[v0] Missing required environment variables")
      return NextResponse.json(
        {
          error: "Server configuration error",
          details: "Missing Supabase credentials",
          debug: {
            hasUrl: !!process.env.NEXT_PUBLIC_SUPABASE_URL,
            hasServiceKey: !!process.env.SUPABASE_SERVICE_ROLE_KEY,
          },
        },
        { status: 500 },
      )
    }

    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY, // Using service role key to bypass RLS
      {
        cookies: {
          get(name: string) {
            return request.cookies.get(name)?.value
          },
          set() {
            // Not needed for service role
          },
          remove() {
            // Not needed for service role
          },
        },
      },
    )

    console.log("[v0] Server client created, fetching orders...")

    const queryPromise = supabase
      .from("orders")
      .select(
        `
        id,
        customer_name,
        email,
        phone,
        status,
        total,
        created_at,
        updated_at,
        furniture_type,
        dimensions,
        materials,
        address,
        notes,
        priority,
        production_status,
        assigned_to,
        order_number
      `,
      )
      .order("created_at", { ascending: false })

    const timeoutPromise = new Promise((_, reject) => {
      setTimeout(() => reject(new Error("Database query timeout after 10 seconds")), 10000)
    })

    const { data, error } = (await Promise.race([queryPromise, timeoutPromise])) as any

    console.log("[v0] Query executed. Error:", error)
    console.log("[v0] Query data count:", data?.length || 0)

    if (error) {
      console.error("[v0] Database error details:", {
        message: error.message,
        details: error.details,
        hint: error.hint,
        code: error.code,
      })
      return NextResponse.json(
        {
          error: "Failed to fetch orders",
          details: error.message,
          debug: {
            code: error.code,
            hint: error.hint,
            details: error.details,
          },
        },
        { status: 500 },
      )
    }

    console.log("[v0] Orders fetched successfully:", data?.length || 0, "orders")

    if (data && data.length > 0) {
      console.log("[v0] Sample order:", {
        id: data[0].id,
        customer: data[0].customer_name,
        status: data[0].status,
        total: data[0].total,
      })
    }

    return NextResponse.json({ orders: data || [] })
  } catch (error) {
    console.error("[v0] Server error in orders list:", error)
    return NextResponse.json(
      {
        error: "Internal server error",
        details: error instanceof Error ? error.message : "Unknown error",
        stack: error instanceof Error ? error.stack : undefined,
      },
      { status: 500 },
    )
  }
}
