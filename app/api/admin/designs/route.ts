import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)

export async function PATCH(request: NextRequest) {
  try {
    const { designId, active, category } = await request.json()

    if (!designId) {
      return NextResponse.json({ error: "Design ID is required" }, { status: 400 })
    }

    // Update the design with admin controls
    const { data, error } = await supabase
      .from("furniture_configurations")
      .update({
        active: active,
        furniture_type: category, // Updated room_type to furniture_type to match database schema
        updated_at: new Date().toISOString(),
      })
      .eq("id", designId)
      .select()

    if (error) {
      console.error("Database error:", error)
      return NextResponse.json({ error: "Failed to update design" }, { status: 500 })
    }

    return NextResponse.json({ success: true, data })
  } catch (error) {
    console.error("API error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

// Get all designs for admin management
export async function GET() {
  try {
    const { data, error } = await supabase
      .from("furniture_configurations")
      .select("*")
      .order("created_at", { ascending: false })

    if (error) {
      console.error("Database error:", error)
      return NextResponse.json({ error: "Failed to fetch designs" }, { status: 500 })
    }

    return NextResponse.json({ designs: data })
  } catch (error) {
    console.error("API error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
