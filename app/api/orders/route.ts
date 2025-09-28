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

    const body = await req.json()
    console.log("[v0] Request body received:", body)

    const {
      user_id, // This comes from the client for guest orders (will be null)
      customer_email,
      customer_name,
      customer_phone,
      billing_address,
      shipping_address,
      client_type,
      company_name,
      vat_number,
      delivery_method,
      payment_method,
      payment_status,
      subtotal,
      discount_amount,
      tax_amount,
      shipping_cost,
      total,
      items,
      notes,
      configuration_id,
      cutting_list_data,
    } = body

    const finalUserId = userId || user_id

    console.log("[v0] Validation check - customer_name:", customer_name)
    console.log("[v0] Validation check - customer_email:", customer_email)
    console.log("[v0] Validation check - total:", total)
    console.log("[v0] Validation check - types:", typeof customer_name, typeof customer_email, typeof total)

    if (!customer_name || !customer_email || !total) {
      console.log("[v0] Validation failed - missing required fields")
      return NextResponse.json(
        {
          error: "Missing required fields: customer_name, customer_email, total",
        },
        { status: 400 },
      )
    }

    console.log("[v0] Validation passed, creating order in database")
    const supabase = getAdminClient()

    const { data: order, error: orderError } = await supabase
      .from("orders")
      .insert([
        {
          user_id: finalUserId,
          customer_name,
          email: customer_email,
          phone: customer_phone,
          address: shipping_address || billing_address, // Use shipping address as primary, fallback to billing
          billing_address,
          shipping_address,
          client_type: client_type || "individual",
          company_name,
          vat_number,
          delivery_method: delivery_method || "standard",
          payment_method,
          payment_status: payment_status || "pending",
          subtotal,
          discount_amount: discount_amount || 0,
          tax_amount: tax_amount || 0,
          shipping_cost: shipping_cost || 0,
          status: "pending",
          total,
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
      return NextResponse.json(
        { error: `Could not find the '${orderError.details}' column of 'orders' in the schema cache` },
        { status: 500 },
      )
    }

    console.log("[v0] Order created successfully:", order)

    if (cutting_list_data && cutting_list_data.line_items && cutting_list_data.line_items.length > 0) {
      console.log("[v0] Processing cutting list data for order:", order.id)
      console.log("[v0] Raw cutting list data:", JSON.stringify(cutting_list_data, null, 2))

      try {
        const cuttingListItems = cutting_list_data.line_items.map((item: any, index: number) => {
          console.log(`[v0] Processing cutting list item ${index}:`, item)
          console.log(`[v0] Item keys:`, Object.keys(item))
          console.log(`[v0] length_mm value:`, item.length_mm, "type:", typeof item.length_mm)
          console.log(`[v0] width_mm value:`, item.width_mm, "type:", typeof item.width_mm)

          const lengthMm =
            typeof item.length_mm === "number"
              ? item.length_mm
              : typeof item.length_mm === "string"
                ? Number.parseInt(item.length_mm) || 0
                : 0
          const widthMm =
            typeof item.width_mm === "number"
              ? item.width_mm
              : typeof item.width_mm === "string"
                ? Number.parseInt(item.width_mm) || 0
                : 0

          console.log(`[v0] Processed dimensions - length_mm:`, lengthMm, "width_mm:", widthMm)

          const grainDirection =
            typeof item.grain_direction === "number"
              ? item.grain_direction
              : typeof item.grain_direction === "string"
                ? Number.parseInt(item.grain_direction) || 0
                : 0

          console.log(`[v0] Processed grain_direction:`, grainDirection, "type:", typeof grainDirection)

          return {
            order_id: order.id,
            material_name: item.material_name,
            plate_number: item.plate_number?.toString() || "1",
            plate_notes: item.plate_notes || null,
            quantity: item.quantity || 1,
            length_mm: lengthMm,
            width_mm: widthMm,
            grain_direction: grainDirection, // Use the processed integer value
            // Handle edge data safely with fallbacks
            front_edge_selected: item.front_edge_selected || false,
            front_edge_name: item.front_edge_selected ? item.front_edge_name : null,
            back_edge_selected: item.back_edge_selected || false,
            back_edge_name: item.back_edge_selected ? item.back_edge_name : null,
            left_edge_selected: item.left_edge_selected || false,
            left_edge_name: item.left_edge_selected ? item.left_edge_name : null,
            right_edge_selected: item.right_edge_selected || false,
            right_edge_name: item.right_edge_selected ? item.right_edge_name : null,
          }
        })

        console.log("[v0] Final cutting list items to insert:", JSON.stringify(cuttingListItems, null, 2))

        const { error: itemsError } = await supabase.from("cutting_list_items").insert(cuttingListItems)

        if (itemsError) {
          console.error("[v0] Error storing cutting list items:", itemsError)
        } else {
          console.log("[v0] Successfully stored cutting list items:", cuttingListItems.length)

          await supabase
            .from("orders")
            .update({
              cutting_list_generated: true,
              cutting_list_generated_at: new Date().toISOString(),
            })
            .eq("id", order.id)
        }
      } catch (cuttingListError) {
        console.error("[v0] Error processing cutting list:", cuttingListError)
      }
    }

    const { error: timelineError } = await supabase.from("order_timeline").insert([
      {
        order_id: order.id,
        status: "pending",
        details: finalUserId ? "Order created by authenticated user" : "Guest order created",
        created_by: finalUserId,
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
