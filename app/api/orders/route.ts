import { NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"
import { getAllOrders } from "@/utils/orders-service"

/**
 * Build a Supabase admin client (service role) for secure DB writes.
 */
function getAdminClient() {
  const url = process.env.SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) {
    throw new Error("Supabase server credentials are not configured")
  }
  return createClient(url, key, { auth: { persistSession: false } })
}

/**
 * Extract and verify the current user from the Authorization Bearer token.
 */
async function getUserIdFromAuthHeader(req: Request): Promise<string | null> {
  const admin = getAdminClient()
  const authz = req.headers.get("authorization") || req.headers.get("Authorization")
  if (!authz?.startsWith("Bearer ")) return null
  const accessToken = authz.slice("Bearer ".length).trim()
  if (!accessToken) return null

  const { data, error } = await admin.auth.getUser(accessToken)
  if (error || !data?.user?.id) return null
  return data.user.id
}

// GET /api/orders - List all orders
export async function GET(req: Request) {
  try {
    const userId = await getUserIdFromAuthHeader(req)
    if (!userId) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 })
    }

    const orders = await getAllOrders()
    return NextResponse.json({ orders })
  } catch (error: any) {
    console.error("Error fetching orders:", error)
    return NextResponse.json({ error: error?.message ?? "Failed to fetch orders" }, { status: 500 })
  }
}

// POST /api/orders - Create new order
export async function POST(req: Request) {
  try {
    console.log("[v0] POST /api/orders - Starting order creation")

    const userId = await getUserIdFromAuthHeader(req)
    console.log("[v0] User ID from auth header:", userId)

    if (!userId) {
      console.log("[v0] Authentication failed - no user ID")
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 })
    }

    const body = await req.json()
    console.log("[v0] Request body received:", body)

    const {
      customer_name,
      email,
      phone,
      address,
      furniture_type,
      dimensions,
      materials,
      features,
      notes,
      total,
      configuration_id,
    } = body

    // Validate required fields
    if (!customer_name || !email || !total) {
      console.log("[v0] Validation failed - missing required fields")
      return NextResponse.json(
        {
          error: "Missing required fields: customer_name, email, total",
        },
        { status: 400 },
      )
    }

    console.log("[v0] Validation passed, creating order in database")
    const supabase = getAdminClient()

    // Create the order
    const { data: order, error: orderError } = await supabase
      .from("orders")
      .insert([
        {
          user_id: userId,
          customer_name,
          email,
          phone,
          address,
          status: "pending",
          total,
          furniture_type: furniture_type || "custom",
          dimensions: dimensions || {},
          materials: materials || {},
          features: features || {},
          notes,
          configuration_id,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        },
      ])
      .select()
      .single()

    if (orderError) {
      console.error("[v0] Error creating order:", orderError)
      return NextResponse.json({ error: "Failed to create order" }, { status: 500 })
    }

    console.log("[v0] Order created successfully:", order)

    // Add initial timeline event
    const { error: timelineError } = await supabase.from("order_timeline").insert([
      {
        order_id: order.id,
        status: "pending",
        details: "Order created and awaiting processing",
        created_by: userId,
      },
    ])

    if (timelineError) {
      console.error("[v0] Error creating timeline event:", timelineError)
    }

    console.log("[v0] Order creation completed successfully")
    return NextResponse.json({ order }, { status: 201 })
  } catch (error: any) {
    console.error("[v0] Error creating order:", error)
    return NextResponse.json({ error: error?.message ?? "Failed to create order" }, { status: 500 })
  }
}
