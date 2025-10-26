import { createClient } from "@/lib/supabase/server"
import { NextResponse } from "next/server"

export async function GET() {
  try {
    console.log("[v0] Verifying migration...")

    const supabase = await createClient()

    // Try to query the category column
    const { data, error } = await supabase.from("furniture_configurations").select("id, category").limit(1)

    if (error) {
      console.log("[v0] Verification failed:", error.message)

      // Check if it's a "column does not exist" error
      if (error.message.includes("column") && error.message.includes("does not exist")) {
        return NextResponse.json({
          success: false,
          error: "The category column has not been added yet. Please run the SQL script in Supabase.",
        })
      }

      return NextResponse.json({
        success: false,
        error: error.message,
      })
    }

    console.log("[v0] Migration verified successfully!")

    return NextResponse.json({
      success: true,
      message: "Category column exists and is ready to use",
    })
  } catch (error) {
    console.error("[v0] Verification error:", error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}
