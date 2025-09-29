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

    const { data: schemaData, error: schemaError } = await supabase.rpc("get_table_columns", {
      table_name_param: "orders",
      schema_name_param: "public",
    })

    // If RPC function doesn't exist or fails, use fallback method
    if (schemaError || !schemaData) {
      console.log("[v0] Schema query failed, using fallback method:", schemaError?.message)

      // Fallback: Get sample data to determine columns
      const { data: sampleData, error: sampleError } = await supabase.from("orders").select("*").limit(1)

      if (sampleError) {
        return NextResponse.json({
          valid: false,
          error: "Could not determine table structure",
          details: sampleError.message,
        })
      }

      // Extract column information from sample data
      const columns =
        sampleData && sampleData.length > 0
          ? Object.keys(sampleData[0]).map((key) => ({
              column_name: key,
              data_type: typeof sampleData[0][key],
              is_nullable: "unknown",
            }))
          : []

      return NextResponse.json({
        valid: true,
        columns: columns,
        method: "sample_data",
        note: "Using sample data method - install SQL function for detailed schema info",
      })
    }

    return NextResponse.json({
      valid: true,
      columns: schemaData,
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
