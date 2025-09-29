import { NextResponse } from "next/server"

export async function GET() {
  try {
    const requiredVars = [
      "SUPABASE_URL",
      "NEXT_PUBLIC_SUPABASE_URL",
      "SUPABASE_SERVICE_ROLE_KEY",
      "NEXT_PUBLIC_SUPABASE_ANON_KEY",
    ]

    const variables: Record<string, boolean> = {}
    const missing: string[] = []

    for (const varName of requiredVars) {
      const exists = !!process.env[varName]
      variables[varName] = exists
      if (!exists) {
        missing.push(varName)
      }
    }

    return NextResponse.json({
      allPresent: missing.length === 0,
      variables,
      missing,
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
