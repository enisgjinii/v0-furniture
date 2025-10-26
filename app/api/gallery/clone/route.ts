import { type NextRequest, NextResponse } from "next/server"
import { createServerClient } from "@supabase/ssr"
import { cookies } from "next/headers"

export async function POST(request: NextRequest) {
  try {
    console.log("[v0] Clone API - Request received")

    const body = await request.json()
    console.log("[v0] Clone API - Request body:", body)

    const { configId } = body

    if (!configId) {
      console.log("[v0] Clone API - Missing configId")
      return NextResponse.json({ error: "Configuration ID is required" }, { status: 400 })
    }

    console.log("[v0] Clone API - Creating Supabase client...")
    const cookieStore = await cookies()
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() {
            return cookieStore.getAll()
          },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options))
          },
        },
      },
    )

    console.log("[v0] Clone API - Getting current user...")
    const {
      data: { user },
    } = await supabase.auth.getUser()

    console.log("[v0] Clone API - User:", user ? user.id : "No user")

    if (!user) {
      console.log("[v0] Clone API - Authentication required")
      return NextResponse.json({ error: "Authentication required" }, { status: 401 })
    }

    console.log("[v0] Clone API - Fetching original configuration:", configId)

    // Fetch the original configuration
    const { data: originalConfig, error: fetchError } = await supabase
      .from("furniture_configurations")
      .select("*")
      .eq("id", configId)
      .eq("active", true)
      .single()

    if (fetchError) {
      console.error("[v0] Clone API - Fetch error:", fetchError)
      return NextResponse.json({ error: "Configuration not found or not available" }, { status: 404 })
    }

    if (!originalConfig) {
      console.log("[v0] Clone API - No configuration found")
      return NextResponse.json({ error: "Configuration not found" }, { status: 404 })
    }

    console.log("[v0] Clone API - Original config found:", originalConfig.name)

    const newConfig = {
      user_id: user.id,
      name: `${originalConfig.name} (Copy)`,
      furniture_type: originalConfig.furniture_type,
      dimensions: originalConfig.dimensions,
      model_config: originalConfig.model_config,
      configuration: originalConfig.configuration,
      materials: originalConfig.materials,
      compartment_doors: originalConfig.compartment_doors,
      back_panel_config: originalConfig.back_panel_config,
      pattern_id: originalConfig.pattern_id,
      preview_url: originalConfig.preview_url,
      active: false,
      category: originalConfig.category,
    }

    console.log("[v0] Clone API - Inserting new configuration...")

    const { data: clonedConfig, error: insertError } = await supabase
      .from("furniture_configurations")
      .insert(newConfig)
      .select()
      .single()

    if (insertError) {
      console.error("[v0] Clone API - Insert error:", insertError)
      return NextResponse.json({ error: `Failed to clone configuration: ${insertError.message}` }, { status: 500 })
    }

    if (!clonedConfig) {
      console.error("[v0] Clone API - No cloned config returned")
      return NextResponse.json({ error: "Failed to create clone" }, { status: 500 })
    }

    console.log("[v0] Clone API - Successfully cloned configuration:", clonedConfig.id)
    return NextResponse.json({ success: true, configId: clonedConfig.id })
  } catch (error) {
    console.error("[v0] Clone API - Unexpected error:", error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Internal server error" },
      { status: 500 },
    )
  }
}
