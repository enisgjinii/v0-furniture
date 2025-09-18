import { createServerClient } from "@supabase/ssr"
import { type NextRequest, NextResponse } from "next/server"

export async function GET(request: NextRequest) {
  try {
    console.log("[v0] GET /api/orders/list - Starting orders fetch")

    // Create server client with service role key to bypass RLS
    const supabase = createServerClient(
      process.env.SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!, // Using service role key to bypass RLS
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

    // Fetch all orders using service role (bypasses RLS)
    const { data, error } = await supabase
      .from("orders")
      .select(`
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
        assigned_to
      `)
      .order("created_at", { ascending: false })

    console.log("[v0] Query executed. Error:", error)
    console.log("[v0] Query data count:", data?.length || 0)

    if (error) {
      console.error("[v0] Database error:", error)
      return NextResponse.json({ error: "Failed to fetch orders", details: error.message }, { status: 500 })
    }

    console.log("[v0] Orders fetched successfully")
    return NextResponse.json({ orders: data || [] })
  } catch (error) {
    console.error("[v0] Server error in orders list:", error)
    return NextResponse.json(
      { error: "Internal server error", details: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 },
    )
  }
}
