import { NextResponse } from "next/server"

export async function GET() {
  try {
    const requiredVars = {
      SUPABASE_URL: !!process.env.SUPABASE_URL,
      SUPABASE_SERVICE_ROLE_KEY: !!process.env.SUPABASE_SERVICE_ROLE_KEY,
      NEXT_PUBLIC_SUPABASE_URL: !!process.env.NEXT_PUBLIC_SUPABASE_URL,
      NEXT_PUBLIC_SUPABASE_ANON_KEY: !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    }

    const allPresent = Object.values(requiredVars).every((v) => v)

    return NextResponse.json({
      allPresent,
      variables: requiredVars,
      supabaseUrlPrefix: process.env.SUPABASE_URL?.substring(0, 30),
    })
  } catch (error) {
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}
