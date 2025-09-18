import { NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"
import { getOrderWithDetails } from "@/utils/orders-service"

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
export async function GET(req: Request, { params }: { params: { id: string } }) {
  try {
    const userId = await getUserIdFromAuthHeader(req)
    if (!userId) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 })
    }

    const order = await getOrderWithDetails(params.id)
    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 })
    }

    return NextResponse.json({ order })
  } catch (error: any) {
    console.error("Error fetching order:", error)
    return NextResponse.json({ error: error?.message ?? "Failed to fetch order" }, { status: 500 })
  }
}

// PATCH /api/orders/[id] - Update order
export async function PATCH(req: Request, { params }: { params: { id: string } }) {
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

    const { error } = await supabase.from("orders").update(updateData).eq("id", params.id)

    if (error) {
      console.error("Error updating order:", error)
      return NextResponse.json({ error: "Failed to update order" }, { status: 500 })
    }

    // Add timeline event if status changed
    if (status) {
      await supabase.from("order_timeline").insert([
        {
          order_id: params.id,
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
export async function DELETE(req: Request, { params }: { params: { id: string } }) {
  try {
    const userId = await getUserIdFromAuthHeader(req)
    if (!userId) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 })
    }

    const supabase = getAdminClient()

    const { error } = await supabase.from("orders").delete().eq("id", params.id)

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
