import { NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"
import { createPaymentSession } from "@/lib/payment-service"
import type { CreatePaymentSessionParams } from "@/lib/payment-service"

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

// POST /api/orders/[id]/payment - Create payment session for order
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  try {
    const userId = await getUserIdFromAuthHeader(req)
    if (!userId) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 })
    }

    const supabase = getAdminClient()

    // Get the order details
    const { data: order, error: orderError } = await supabase.from("orders").select("*").eq("id", id).single()

    if (orderError || !order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 })
    }

    // Check if order is already paid
    if (order.status === "paid" || order.status === "processing") {
      return NextResponse.json({ error: "Order is already paid or being processed" }, { status: 409 })
    }

    const body = await req.json()
    const { success_url, cancel_url, cutting_list_data } = body

    // Validate required URLs
    if (!success_url || !cancel_url) {
      return NextResponse.json({ error: "success_url and cancel_url are required" }, { status: 400 })
    }

    // Create payment session parameters
    const sessionParams: CreatePaymentSessionParams = {
      order_id: order.id,
      order_number: order.order_number,
      amount: order.total,
      currency: "eur",
      customer_email: order.email,
      customer_name: order.customer_name,
      success_url,
      cancel_url,
      cutting_list_data: cutting_list_data ? JSON.stringify(cutting_list_data) : undefined,
    }

    // Create the payment session
    const session = await createPaymentSession(sessionParams)

    // Update order status to pending_payment
    await supabase
      .from("orders")
      .update({
        status: "pending_payment",
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)

    // Add timeline event
    await supabase.from("order_timeline").insert([
      {
        order_id: id,
        status: "pending_payment",
        details: `Payment session created: ${session.id}`,
        created_by: userId,
      },
    ])

    return NextResponse.json({
      session_id: session.id,
      session_url: session.url,
      amount: session.amount,
      currency: session.currency,
    })
  } catch (error: any) {
    console.error("Error creating payment session:", error)
    return NextResponse.json({ error: error?.message ?? "Failed to create payment session" }, { status: 500 })
  }
}
