import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { createAdminClient } from "@/lib/supabase/admin"

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const { status, details } = await request.json()
    const orderId = id

    console.log(`[v0] API: Updating order ${orderId} status to ${status}`)

    // Create server-side Supabase client for authentication
    const supabase = await createClient()

    // Get current user session
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser()

    if (userError || !user) {
      console.error("[v0] API: Authentication error:", userError)
      return NextResponse.json({ error: "Authentication required" }, { status: 401 })
    }

    console.log(`[v0] API: Authenticated user: ${user.email}`)

    const adminSupabase = createAdminClient()

    // Check if order exists first
    const { data: existingOrder, error: fetchError } = await adminSupabase
      .from("orders")
      .select("id, status, customer_name")
      .eq("id", orderId)
      .single()

    if (fetchError) {
      console.error("[v0] API: Error fetching order:", fetchError)
      return NextResponse.json({ error: `Failed to fetch order: ${fetchError.message}` }, { status: 404 })
    }

    if (!existingOrder) {
      console.error("[v0] API: Order not found")
      return NextResponse.json({ error: "Order not found" }, { status: 404 })
    }

    console.log(`[v0] API: Found order: ${existingOrder.customer_name}, current status: ${existingOrder.status}`)

    // Update the order status using admin client
    const { error: updateError } = await adminSupabase
      .from("orders")
      .update({
        status,
        updated_at: new Date().toISOString(),
      })
      .eq("id", orderId)

    if (updateError) {
      console.error("[v0] API: Error updating order:", updateError)
      return NextResponse.json({ error: `Failed to update order: ${updateError.message}` }, { status: 500 })
    }

    console.log(`[v0] API: Order status updated successfully`)

    // Add timeline event using admin client
    try {
      const { error: timelineError } = await adminSupabase.from("order_timeline").insert([
        {
          order_id: orderId,
          status,
          details,
          created_by: user.id,
        },
      ])

      if (timelineError) {
        console.warn("[v0] API: Timeline event failed:", timelineError)
        // Don't fail the entire operation if timeline fails
      } else {
        console.log("[v0] API: Timeline event added successfully")
      }
    } catch (timelineError) {
      console.warn("[v0] API: Timeline event error:", timelineError)
    }

    return NextResponse.json({
      success: true,
      message: "Order status updated successfully",
    })
  } catch (error) {
    console.error("[v0] API: Unexpected error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
