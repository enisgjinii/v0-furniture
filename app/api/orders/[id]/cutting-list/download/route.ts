import { type NextRequest, NextResponse } from "next/server"
import { createServerClient } from "@supabase/ssr"
import { generateCuttingListExcel } from "@/lib/excel-handler"

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
      cookies: {
        get() {
          return undefined
        },
        set() {},
        remove() {},
      },
    })

    console.log("[v0] Download API - Order ID:", params.id)

    const orderId = params.id

    // Get order with items
    const { data: order, error: orderError } = await supabase
      .from("orders")
      .select(`
        *,
        order_items (
          id,
          quantity,
          width,
          height,
          depth,
          material,
          finish,
          edge_banding,
          notes,
          designs (
            name,
            category
          )
        )
      `)
      .eq("id", orderId)
      .single()

    console.log("[v0] Download API - Order query result:", { order: !!order, error: orderError })

    if (orderError || !order) {
      console.log("[v0] Download API - Order not found:", orderError)
      return NextResponse.json({ error: "Order not found" }, { status: 404 })
    }

    // Check if cutting list already exists
    const { data: existingCuttingList } = await supabase
      .from("cutting_lists")
      .select("file_path")
      .eq("order_id", orderId)
      .single()

    let filePath: string

    if (existingCuttingList?.file_path) {
      // Use existing file
      filePath = existingCuttingList.file_path
    } else {
      // Generate new cutting list
      const excelBuffer = await generateCuttingListExcel(order)

      // Save to Supabase storage
      const fileName = `Order_${orderId.slice(0, 8)}.xlsx`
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

      filePath = uploadData.path

      // Save cutting list record
      await supabase.from("cutting_lists").upsert({
        order_id: orderId,
        file_path: filePath,
        generated_at: new Date().toISOString(),
        status: "ready",
      })
    }

    // Get file from storage
    const { data: fileData, error: downloadError } = await supabase.storage.from("cutting-lists").download(filePath)

    if (downloadError || !fileData) {
      return NextResponse.json({ error: "Failed to download cutting list" }, { status: 500 })
    }

    // Convert blob to buffer
    const buffer = await fileData.arrayBuffer()

    // Return file as download
    return new NextResponse(buffer, {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="Order_${orderId.slice(0, 8)}.xlsx"`,
        "Content-Length": buffer.byteLength.toString(),
      },
    })
  } catch (error) {
    console.error("[v0] Download API - Error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
