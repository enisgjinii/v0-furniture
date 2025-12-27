import { NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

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

// GET /api/orders/[id] - Get order details
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  try {
    const userId = await getUserIdFromAuthHeader(req)
    if (!userId) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 })
    }

    const supabase = getAdminClient()

    const { data: order, error } = await supabase
      .from("orders")
      .select(`
        id,
        customer_name,
        email,
        phone,
        address,
        status,
        total,
        created_at,
        updated_at,
        furniture_type,
        dimensions,
        materials,
        features,
        notes,
        shipping_address,
        billing_address,
        payment_status,
        order_number,
        subtotal,
        discount_amount,
        tax_amount,
        shipping_cost,
        priority,
        production_status,
        client_type,
        company_name,
        delivery_method,
        payment_method,
        configuration_id,
        assigned_to,
        assignment_date,
        estimated_completion_date,
        customer_approval,
        cutting_list_generated
      `)
      .eq("id", id)
      .single()

    if (error) {
      if (error.code === "PGRST116") {
        return NextResponse.json({ error: "Order not found" }, { status: 404 })
      }
      console.error("Database error:", error)
      return NextResponse.json({ error: "Failed to fetch order" }, { status: 500 })
    }

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 })
    }

    // Fetch order items
    const { data: items, error: itemsError } = await supabase
      .from("order_items")
      .select("id, order_id, description, price, quantity, created_at")
      .eq("order_id", id)

    if (itemsError) {
      console.warn("Error fetching order items:", itemsError)
    }

    // Fetch timeline events
    const { data: timeline, error: timelineError } = await supabase
      .from("order_timeline")
      .select("id, order_id, status, details, created_by, created_at")
      .eq("order_id", id)
      .order("created_at", { ascending: false })

    if (timelineError) {
      console.warn("Error fetching timeline:", timelineError)
    }

    const result = {
      ...order,
      items: items || [],
      timeline: timeline || [],
      customer: {
        name: order.customer_name,
        email: order.email,
        phone: order.phone,
      },
    }

    return NextResponse.json({ order: result })
  } catch (error: any) {
    console.error("Error fetching order:", error)
    return NextResponse.json({ error: error?.message ?? "Failed to fetch order" }, { status: 500 })
  }
}

// PATCH /api/orders/[id] - Update order
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  try {
    const userId = await getUserIdFromAuthHeader(req)
    if (!userId) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 })
    }

    const body = await req.json()
    const { status, notes, production_status, customer_approval } = body

    const supabase = getAdminClient()

    const updateData: any = {
      updated_at: new Date().toISOString(),
    }

    if (status) updateData.status = status
    if (notes !== undefined) updateData.notes = notes
    if (production_status) updateData.production_status = production_status
    if (customer_approval !== undefined) updateData.customer_approval = customer_approval

    const { error } = await supabase.from("orders").update(updateData).eq("id", id)

    if (error) {
      console.error("Error updating order:", error)
      return NextResponse.json({ error: "Failed to update order" }, { status: 500 })
    }

    // Add timeline event if status changed
    if (status) {
      await supabase.from("order_timeline").insert([
        {
          order_id: id,
          status,
          details: `Order status updated to ${status}`,
          created_by: userId,
        },
      ])
    }

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error("Error updating order:", error)
    return NextResponse.json({ error: error?.message ?? "Failed to update order" }, { status: 500 })
  }
}

// DELETE /api/orders/[id] - Delete order
export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  try {
    const userId = await getUserIdFromAuthHeader(req)
    if (!userId) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 })
    }

    const supabase = getAdminClient()

    const { error } = await supabase.from("orders").delete().eq("id", id)

    if (error) {
      console.error("Error deleting order:", error)
      return NextResponse.json({ error: "Failed to delete order" }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error("Error deleting order:", error)
    return NextResponse.json({ error: error?.message ?? "Failed to delete order" }, { status: 500 })
  }
}
