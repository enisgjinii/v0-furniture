import { NextResponse } from "next/server"
import { createServerClient } from "@supabase/ssr"
import { cookies } from "next/headers"

export async function GET() {
  try {
    const cookieStore = await cookies()

    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          get(name: string) {
            return cookieStore.get(name)?.value
          },
          set() {},
          remove() {},
        },
      },
    )

    // Get current user
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser()

    if (userError || !user) {
      return NextResponse.json({
        roles: [],
        error: "No authenticated user",
      })
    }

    // Get user roles
    const { data: roleData, error: roleError } = await supabase
      .from("role_assignments")
      .select(
        `
        user_roles!inner (
          name
        )
      `,
      )
      .eq("user_id", user.id)

    if (roleError) {
      return NextResponse.json({
        roles: [],
        userId: user.id,
        error: roleError.message,
      })
    }

    const roles = roleData?.map((item: any) => item.user_roles?.name).filter(Boolean) || []

    return NextResponse.json({
      roles,
      userId: user.id,
      email: user.email,
    })
  } catch (error) {
    return NextResponse.json({
      roles: [],
      error: error instanceof Error ? error.message : "Unknown error",
    })
  }
}
