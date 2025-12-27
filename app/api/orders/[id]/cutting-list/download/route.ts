import { type NextRequest, NextResponse } from "next/server"
import { createServerClient } from "@supabase/ssr"
import { generateCuttingListExcel } from "@/lib/excel-handler"

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id: orderId } = await params
  try {
    const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
      cookies: {
        get() {
          return undefined
        },
        set() { },
        remove() { },
      },
    })

    console.log("[v0] Download API - Order ID:", orderId)

    // Get order with cutting list items
    const { data: order, error: orderError } = await supabase
      .from("orders")
      .select(`
        *,
        cutting_list_items (
          id,
          material_name,
          plate_number,
          plate_notes,
          quantity,
          length_mm,
          width_mm,
          grain_direction,
          front_edge_selected,
          front_edge_name,
          back_edge_selected,
          back_edge_name,
          left_edge_selected,
          left_edge_name,
          right_edge_selected,
          right_edge_name
        )
      `)
      .eq("id", orderId)
      .single()

    console.log("[v0] Download API - Order query result:", { order: !!order, error: orderError })

    if (orderError || !order) {
      console.log("[v0] Download API - Order not found:", orderError)
      return NextResponse.json({ error: "Order not found" }, { status: 404 })
    }

    if (!order.cutting_list_items || order.cutting_list_items.length === 0) {
      console.log("[v0] Download API - No cutting list items found for order:", orderId)
      return NextResponse.json({ error: "No cutting list items found for this order" }, { status: 404 })
    }

    console.log("[v0] Download API - Generating cutting list Excel for order:", orderId)
    const excelBuffer = await generateCuttingListExcel(order)

    // Convert to proper format for response
    const responseBody = Buffer.isBuffer(excelBuffer)
      ? excelBuffer
      : Buffer.from(excelBuffer as ArrayBuffer)

    console.log("[v0] Download API - Excel file generated successfully, size:", responseBody.length)

    // Return file as download
    return new NextResponse(responseBody as unknown as BodyInit, {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="CuttingList_Order_${orderId.slice(0, 8)}.xlsx"`,
        "Content-Length": responseBody.length.toString(),
      },
    })
  } catch (error) {
    console.error("[v0] Download API - Error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
