import { NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

export async function GET() {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

    if (!supabaseUrl || !supabaseServiceKey) {
      return NextResponse.json(
        {
          rlsEnabled: false,
          error: "Missing Supabase credentials",
        },
        { status: 500 },
      )
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey)

    // Check if RLS is enabled on orders table
    const { data: tableInfo, error: tableError } = await supabase.rpc("check_rls_status", {
      table_name: "orders",
    })

    if (tableError) {
      // Fallback: try to query pg_tables
      const { data: pgData, error: pgError } = await supabase
        .from("pg_tables")
        .select("rowsecurity")
        .eq("tablename", "orders")
        .eq("schemaname", "public")
        .single()

      if (pgError) {
        return NextResponse.json({
          rlsEnabled: false,
          error: "Could not determine RLS status",
          details: pgError.message,
        })
      }

      return NextResponse.json({
        rlsEnabled: pgData?.rowsecurity || false,
        policies: [],
        method: "pg_tables",
      })
    }

    // Try to get RLS policies
    const { data: policies, error: policiesError } = await supabase
      .from("pg_policies")
      .select("*")
      .eq("tablename", "orders")

    return NextResponse.json({
      rlsEnabled: tableInfo?.rls_enabled || false,
      policies: policies || [],
      policiesError: policiesError?.message,
    })
  } catch (error) {
    console.error("[v0] RLS check error:", error)
    return NextResponse.json(
      {
        rlsEnabled: false,
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}
