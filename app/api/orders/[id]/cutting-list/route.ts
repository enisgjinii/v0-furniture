import { NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"
import { generateCuttingListExcel, validateCuttingListInput } from "@/lib/excel-handler"
import type { CuttingListInput } from "@/lib/excel-handler"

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

// POST /api/orders/[id]/cutting-list - Generate cutting list for order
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

    // Check if cutting list already exists
    if (order.cutting_list_generated) {
      return NextResponse.json(
        {
          error: "Cutting list already generated for this order",
          file_url: order.production_file_url,
        },
        { status: 409 },
      )
    }

    const body = (await req.json()) as CuttingListInput

    // Validate the cutting list input
    const validatedInput = validateCuttingListInput(body)

    // Ensure order number matches
    if (validatedInput.order_number !== order.order_number) {
      return NextResponse.json(
        {
          error: "Order number mismatch",
        },
        { status: 400 },
      )
    }

    // Generate the Excel cutting list
    const excelBuffer = await generateCuttingListExcel(order)

    const fileName = `Order_${order.id.slice(0, 8)}.xlsx`
    const { data: uploadData, error: uploadError } = await supabase.storage
      .from("cutting-lists")
      .upload(fileName, excelBuffer, {
        contentType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        upsert: true,
      })

    if (uploadError) {
      console.error("Error uploading file:", uploadError)
      return NextResponse.json({ error: "Failed to save cutting list" }, { status: 500 })
    }

    const { data: urlData } = supabase.storage.from("cutting-lists").getPublicUrl(fileName)
    const fileUrl = urlData.publicUrl

    // Store cutting list items in database
    const cuttingListItems = validatedInput.line_items.map((item) => ({
      order_id: id,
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
      console.error("Error storing cutting list items:", itemsError)
      return NextResponse.json({ error: "Failed to store cutting list items" }, { status: 500 })
    }

    // Update order with cutting list info
    const { error: updateError } = await supabase
      .from("orders")
      .update({
        cutting_list_generated: true,
        cutting_list_generated_at: new Date().toISOString(),
        production_file_url: fileUrl, // Use the public URL instead of file path
        status: "processing",
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)

    if (updateError) {
      console.error("Error updating order:", updateError)
      return NextResponse.json({ error: "Failed to update order" }, { status: 500 })
    }

    // Add timeline event
    await supabase.from("order_timeline").insert([
      {
        order_id: id,
        status: "cutting_list_generated",
        details: `Cutting list generated: ${fileName}`,
        created_by: userId,
      },
    ])

    return NextResponse.json(
      {
        order_number: order.id.slice(0, 8),
        rows_written: validatedInput.line_items.length,
        file_name: fileName,
        file_url: fileUrl, // Return the public URL
        next_actions: ["operator_download_available"],
      },
      { status: 201 },
    )
  } catch (error: any) {
    console.error("Error generating cutting list:", error)

    if (error.code === "VALIDATION_ERROR") {
      return NextResponse.json(error, { status: 400 })
    }

    return NextResponse.json(
      {
        error: error?.message ?? "Failed to generate cutting list",
      },
      { status: 500 },
    )
  }
}

// GET /api/orders/[id]/cutting-list - Get cutting list items for order
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  try {
    const userId = await getUserIdFromAuthHeader(req)
    if (!userId) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 })
    }

    const supabase = getAdminClient()

    // Get cutting list items for the order
    const { data: items, error } = await supabase
      .from("cutting_list_items")
      .select("*")
      .eq("order_id", id)
      .order("created_at", { ascending: true })

    if (error) {
      console.error("Error fetching cutting list items:", error)
      return NextResponse.json({ error: "Failed to fetch cutting list items" }, { status: 500 })
    }

    return NextResponse.json({ items: items || [] })
  } catch (error: any) {
    console.error("Error fetching cutting list:", error)
    return NextResponse.json({ error: error?.message ?? "Failed to fetch cutting list" }, { status: 500 })
  }
}
