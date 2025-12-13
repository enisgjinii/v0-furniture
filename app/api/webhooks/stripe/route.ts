import { NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"
import { generateCuttingListExcel } from "@/lib/excel-handler"
import type { CuttingListInput } from "@/lib/excel-handler"
import Stripe from "stripe"

let stripeClient: Stripe | null = null

function getStripeClient(): Stripe {
  const apiKey = process.env.STRIPE_SECRET_KEY
  if (!apiKey) {
    throw new Error("STRIPE_SECRET_KEY is not configured")
  }

  if (!stripeClient) {
    stripeClient = new Stripe(apiKey, {
      apiVersion: "2024-11-20.acacia",
    })
  }

  return stripeClient
}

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

// POST /api/webhooks/stripe - Handle Stripe webhook events
export async function POST(req: Request) {
  try {
    let stripe: Stripe
    try {
      stripe = getStripeClient()
    } catch (err: unknown) {
      console.error("[v0] Stripe client configuration error:", err)
      return NextResponse.json({ error: "Stripe is not configured" }, { status: 500 })
    }

    const body = await req.text()
    const signature = req.headers.get("stripe-signature")

    if (!signature) {
      console.error("[v0] No stripe-signature header found")
      return NextResponse.json({ error: "No signature provided" }, { status: 400 })
    }

    if (!process.env.STRIPE_WEBHOOK_SECRET) {
      console.error("[v0] STRIPE_WEBHOOK_SECRET not configured")
      return NextResponse.json({ error: "Webhook secret not configured" }, { status: 500 })
    }

    let event: Stripe.Event

    try {
      event = stripe.webhooks.constructEvent(
        body,
        signature,
        process.env.STRIPE_WEBHOOK_SECRET
      )
    } catch (err: any) {
      console.error("[v0] Webhook signature verification failed:", err.message)
      return NextResponse.json({ error: `Webhook Error: ${err.message}` }, { status: 400 })
    }

    console.log(`[v0] Received Stripe webhook: ${event.type}`)

    // Handle different event types
    switch (event.type) {
      case "checkout.session.completed":
        await handleCheckoutSessionCompleted(event.data.object as Stripe.Checkout.Session)
        break

      case "payment_intent.succeeded":
        await handlePaymentIntentSucceeded(event.data.object as Stripe.PaymentIntent)
        break

      case "payment_intent.payment_failed":
        await handlePaymentIntentFailed(event.data.object as Stripe.PaymentIntent)
        break

      default:
        console.log(`[v0] Unhandled event type: ${event.type}`)
    }

    return NextResponse.json({ received: true })
  } catch (error: any) {
    console.error("[v0] Webhook error:", error)
    return NextResponse.json({ error: error?.message ?? "Webhook processing failed" }, { status: 400 })
  }
}

/**
 * Handle successful checkout session completion
 */
async function handleCheckoutSessionCompleted(session: Stripe.Checkout.Session) {
  try {
    console.log(`[v0] Processing checkout session: ${session.id}`)

    const supabase = getAdminClient()

    // Extract order information from session metadata
    const orderId = session.metadata?.order_id

    if (!orderId) {
      console.error("[v0] No order_id in session metadata")
      return
    }

    const { error: updateError } = await supabase
      .from("orders")
      .update({
        payment_status: "paid",
        status: "processing",
        updated_at: new Date().toISOString(),
      })
      .eq("id", orderId)

    if (updateError) {
      console.error("[v0] Error updating order status:", updateError)
      return
    }

    // Add timeline event
    await supabase.from("order_timeline").insert([
      {
        order_id: orderId,
        status: "paid",
        details: `Payment completed via Stripe session: ${session.id}`,
        created_by: null, // System event
      },
    ])

    console.log(`[v0] Successfully processed checkout session for order ${orderId}`)
  } catch (error) {
    console.error("[v0] Error handling checkout session:", error)
  }
}

/**
 * Handle successful payment intent
 */
async function handlePaymentIntentSucceeded(paymentIntent: Stripe.PaymentIntent) {
  try {
    console.log(`[v0] Processing payment intent: ${paymentIntent.id}`)

    const supabase = getAdminClient()

    // Extract order information from payment intent metadata
    const orderId = paymentIntent.metadata?.order_id

    if (!orderId) {
      console.error("[v0] No order_id in payment intent metadata")
      return
    }

    // Update order status if not already updated
    const { data: order, error: fetchError } = await supabase.from("orders").select("status").eq("id", orderId).single()

    if (fetchError) {
      console.error("[v0] Error fetching order:", fetchError)
      return
    }

    if (order.status !== "paid") {
      const { error: updateError } = await supabase
        .from("orders")
        .update({
          status: "paid",
          updated_at: new Date().toISOString(),
        })
        .eq("id", orderId)

      if (updateError) {
        console.error("[v0] Error updating order status:", updateError)
        return
      }

      // Add timeline event
      await supabase.from("order_timeline").insert([
        {
          order_id: orderId,
          status: "paid",
          details: `Payment confirmed via Stripe payment intent: ${paymentIntent.id}`,
          created_by: null, // System event
        },
      ])
    }

    console.log(`[v0] Successfully processed payment intent for order ${orderId}`)
  } catch (error) {
    console.error("[v0] Error handling payment intent:", error)
  }
}

/**
 * Handle failed payment intent
 */
async function handlePaymentIntentFailed(paymentIntent: Stripe.PaymentIntent) {
  try {
    console.log(`[v0] Processing failed payment intent: ${paymentIntent.id}`)

    const supabase = getAdminClient()

    // Extract order information from payment intent metadata
    const orderId = paymentIntent.metadata?.order_id

    if (!orderId) {
      console.error("[v0] No order_id in payment intent metadata")
      return
    }

    // Update order status to payment_failed
    const { error: updateError } = await supabase
      .from("orders")
      .update({
        status: "payment_failed",
        updated_at: new Date().toISOString(),
      })
      .eq("id", orderId)

    if (updateError) {
      console.error("[v0] Error updating order status:", updateError)
      return
    }

    // Add timeline event
    await supabase.from("order_timeline").insert([
      {
        order_id: orderId,
        status: "payment_failed",
        details: `Payment failed via Stripe payment intent: ${paymentIntent.id}. Reason: ${paymentIntent.last_payment_error?.message || "Unknown"}`,
        created_by: null, // System event
      },
    ])

    console.log(`[v0] Successfully processed failed payment for order ${orderId}`)
  } catch (error) {
    console.error("[v0] Error handling failed payment:", error)
  }
}

/**
 * Generate and store cutting list for an order
 */
async function generateAndStoreCuttingList(orderId: string, cuttingListInput: CuttingListInput) {
  try {
    console.log(`[v0] Generating cutting list for order ${orderId}`)

    const supabase = getAdminClient()

    // Check if cutting list already exists
    const { data: existingOrder, error: fetchError } = await supabase
      .from("orders")
      .select("cutting_list_generated, order_number")
      .eq("id", orderId)
      .single()

    if (fetchError) {
      console.error("[v0] Error fetching order:", fetchError)
      return
    }

    if (existingOrder.cutting_list_generated) {
      console.log(`[v0] Cutting list already generated for order ${orderId}`)
      return
    }

    // Generate the Excel cutting list
    const result = await generateCuttingListExcel(cuttingListInput)

    // Store cutting list items in database
    const cuttingListItems = cuttingListInput.line_items.map((item) => ({
      order_id: orderId,
      material_name: item.material_name,
      plate_number: item.plate_number.toString(),
      plate_notes: item.plate_notes || null,
      quantity: item.quantity,
      length_mm: item.length,
      width_mm: item.width,
      grain_direction: item.grain_direction,
      front_edge_selected: item.edges.front.selected,
      front_edge_name: item.edges.front.selected ? item.edges.front.name : null,
      back_edge_selected: item.edges.back.selected,
      back_edge_name: item.edges.back.selected ? item.edges.back.name : null,
      left_edge_selected: item.edges.left.selected,
      left_edge_name: item.edges.left.selected ? item.edges.left.name : null,
      right_edge_selected: item.edges.right.selected,
      right_edge_name: item.edges.right.selected ? item.edges.right.name : null,
    }))

    // Insert cutting list items
    const { error: itemsError } = await supabase.from("cutting_list_items").insert(cuttingListItems)

    if (itemsError) {
      console.error("[v0] Error storing cutting list items:", itemsError)
      return
    }

    // Update order with cutting list info
    const { error: updateError } = await supabase
      .from("orders")
      .update({
        cutting_list_generated: true,
        cutting_list_generated_at: new Date().toISOString(),
        production_file_url: result.file_url,
        status: "processing",
        updated_at: new Date().toISOString(),
      })
      .eq("id", orderId)

    if (updateError) {
      console.error("[v0] Error updating order:", updateError)
      return
    }

    // Add timeline event
    await supabase.from("order_timeline").insert([
      {
        order_id: orderId,
        status: "cutting_list_generated",
        details: `Cutting list automatically generated: ${result.file_name}`,
        created_by: null, // System event
      },
    ])

    console.log(`[v0] Successfully generated cutting list for order ${existingOrder.order_number}`)
  } catch (error) {
    console.error("[v0] Error generating cutting list:", error)
  }
}
