import { NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

export async function GET() {
  try {
    const supabaseUrl = process.env.SUPABASE_URL
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

    if (!supabaseUrl || !serviceRoleKey) {
      return NextResponse.json({
        allExist: false,
        error: "Missing Supabase credentials",
      })
    }

    const supabase = createClient(supabaseUrl, serviceRoleKey)

    const tablesToCheck = ["user_roles", "role_assignments"]
    const tables: Record<string, { exists: boolean; count?: number }> = {}
    const missing: string[] = []

    for (const tableName of tablesToCheck) {
      const { error, count } = await supabase.from(tableName).select("id", { count: "exact" }).limit(1)

      if (error) {
        tables[tableName] = { exists: false }
        missing.push(tableName)
      } else {
        tables[tableName] = { exists: true, count: count || 0 }
      }
    }

    return NextResponse.json({
      allExist: missing.length === 0,
      tables,
      missing,
    })
  } catch (error) {
    return NextResponse.json({
      allExist: false,
      error: error instanceof Error ? error.message : "Unknown error",
    })
  }
}
