import { NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

export async function GET() {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

    if (!supabaseUrl || !supabaseServiceKey || !supabaseAnonKey) {
      return NextResponse.json(
        {
          rlsEnabled: false,
          error: "Missing Supabase credentials",
        },
        { status: 500 },
      )
    }

    // Create two clients: one with service role (bypasses RLS) and one with anon key (respects RLS)
    const serviceClient = createClient(supabaseUrl, supabaseServiceKey)
    const anonClient = createClient(supabaseUrl, supabaseAnonKey)

    // Test 1: Service role should always work
    const { data: serviceData, error: serviceError } = await serviceClient
      .from("orders")
      .select("id", { count: "exact", head: true })
      .limit(1)

    if (serviceError) {
      return NextResponse.json({
        rlsEnabled: false,
        error: "Service role cannot access orders table",
        details: serviceError.message,
        recommendation: "Check if orders table exists and service role key is correct",
      })
    }

    // Test 2: Anon key access (will fail if RLS is enabled without public policies)
    const { data: anonData, error: anonError } = await anonClient
      .from("orders")
      .select("id", { count: "exact", head: true })
      .limit(1)

    // If anon key fails, RLS is likely enabled and working
    if (anonError) {
      // Check if it's an RLS policy violation
      const isRLSError =
        anonError.code === "42501" || // insufficient_privilege
        anonError.code === "PGRST301" || // PostgREST RLS error
        anonError.message.toLowerCase().includes("policy") ||
        anonError.message.toLowerCase().includes("permission")

      if (isRLSError) {
        return NextResponse.json({
          rlsEnabled: true,
          status: "protected",
          message: "RLS is enabled and blocking anonymous access (good!)",
          serviceRoleWorks: true,
          anonKeyBlocked: true,
          details: anonError.message,
        })
      }

      // Some other error
      return NextResponse.json({
        rlsEnabled: "unknown",
        error: "Anon key access failed for unknown reason",
        details: anonError.message,
      })
    }

    // If anon key works, RLS might be disabled or has permissive policies
    return NextResponse.json({
      rlsEnabled: false,
      status: "warning",
      message: "Anonymous access is allowed - RLS may be disabled or has public policies",
      serviceRoleWorks: true,
      anonKeyWorks: true,
      recommendation: "Consider enabling RLS and restricting access to authenticated users only",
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
