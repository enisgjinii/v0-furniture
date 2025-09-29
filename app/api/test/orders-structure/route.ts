import { NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

export async function GET() {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

    if (!supabaseUrl || !supabaseServiceKey) {
      return NextResponse.json(
        {
          valid: false,
          error: "Missing Supabase credentials",
        },
        { status: 500 },
      )
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey)

    // Query information_schema to get table structure
    const { data, error } = await supabase
      .from("information_schema.columns")
      .select("column_name, data_type, is_nullable")
      .eq("table_name", "orders")
      .eq("table_schema", "public")

    if (error) {
      // Fallback: try to describe the table by querying it
      const { data: sampleData, error: sampleError } = await supabase.from("orders").select("*").limit(1)

      if (sampleError) {
        return NextResponse.json({
          valid: false,
          error: "Could not determine table structure",
          details: sampleError.message,
        })
      }

      // Extract column names from sample data
      const columns = sampleData && sampleData.length > 0 ? Object.keys(sampleData[0]) : []

      return NextResponse.json({
        valid: true,
        columns: columns,
        method: "sample",
      })
    }

    return NextResponse.json({
      valid: true,
      columns: data,
      method: "information_schema",
    })
  } catch (error) {
    console.error("[v0] Orders structure check error:", error)
    return NextResponse.json(
      {
        valid: false,
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}
