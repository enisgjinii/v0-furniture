import { createServerClient } from "@supabase/ssr"
import { type NextRequest, NextResponse } from "next/server"

export async function GET(request: NextRequest) {
  try {
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
      return NextResponse.json(
        {
          error: "Missing environment variables",
        },
        { status: 500 },
      )
    }

    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      {
        cookies: {
          get(name: string) {
            return request.cookies.get(name)?.value
          },
          set() {},
          remove() {},
        },
      },
    )

    const {
      data: { session },
    } = await supabase.auth.getSession()

    if (!session) {
      return NextResponse.json({
        authenticated: false,
        roles: [],
        message: "User not authenticated",
      })
    }

    const adminSupabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      {
        cookies: {
          get() {
            return undefined
          },
          set() {},
          remove() {},
        },
      },
    )

    const { data: roleAssignments, error } = await adminSupabase
      .from("role_assignments")
      .select(
        `
        role_id,
        user_roles (
          name
        )
      `,
      )
      .eq("user_id", session.user.id)

    if (error) {
      return NextResponse.json({
        authenticated: true,
        userId: session.user.id,
        roles: [],
        error: error.message,
      })
    }

    const roles = roleAssignments?.map((ra: any) => ra.user_roles?.name).filter(Boolean) || []

    return NextResponse.json({
      authenticated: true,
      userId: session.user.id,
      email: session.user.email,
      roles,
      hasAccess: roles.includes("admin") || roles.includes("operator"),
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
