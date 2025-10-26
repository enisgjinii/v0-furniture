import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)

export async function PATCH(request: NextRequest) {
  try {
    const { designId, active, category } = await request.json()

    console.log("[v0] Admin API - Updating design:", { designId, active, category })

    if (!designId) {
      return NextResponse.json({ error: "Design ID is required" }, { status: 400 })
    }

    if (category && !["kitchen", "bedroom", "bathroom", "living room"].includes(category)) {
      return NextResponse.json({ error: "Invalid category" }, { status: 400 })
    }

    const { data, error } = await supabase
      .from("furniture_configurations")
      .update({
        active: active,
        category: category,
        updated_at: new Date().toISOString(),
      })
      .eq("id", designId)
      .select()

    if (error) {
      console.error("[v0] Admin API - Database error:", error)
      return NextResponse.json({ error: "Failed to update design", details: error.message }, { status: 500 })
    }

    console.log("[v0] Admin API - Successfully updated design:", data)
    return NextResponse.json({ success: true, data })
  } catch (error) {
    console.error("[v0] Admin API - Error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

// Get all designs for admin management
export async function GET() {
  try {
    console.log("[v0] Admin API - Fetching all designs")

    const { data, error } = await supabase
      .from("furniture_configurations")
      .select("*")
      .order("created_at", { ascending: false })

    if (error) {
      console.error("[v0] Admin API - Database error:", error)
      return NextResponse.json({ error: "Failed to fetch designs" }, { status: 500 })
    }

    console.log(`[v0] Admin API - Found ${data?.length || 0} designs`)
    return NextResponse.json({ designs: data })
  } catch (error) {
    console.error("[v0] Admin API - Error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
