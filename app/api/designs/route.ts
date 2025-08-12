import { NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

type UpsertBody = {
  id?: string
  name: string
  furniture_type?: string
  dimensions?: Record<string, any> | null
  materials?: Record<string, any> | null
  model_config?: Record<string, any> | null
  configuration?: Record<string, any> | null
}

/**
 * Build a Supabase admin client (service role) for secure DB writes.
 */
function getAdminClient() {
  const url = process.env.SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) {
    throw new Error("Supabase server credentials are not configured")
  }
  return createClient(url, key, { auth: { persistSession: false } })
}

/**
 * Extract and verify the current user from the Authorization Bearer token.
 */
async function getUserIdFromAuthHeader(req: Request): Promise<string | null> {
  const admin = getAdminClient()
  const authz = req.headers.get("authorization") || req.headers.get("Authorization")
  if (!authz?.startsWith("Bearer ")) return null
  const accessToken = authz.slice("Bearer ".length).trim()
  if (!accessToken) return null

  const { data, error } = await admin.auth.getUser(accessToken)
  if (error || !data?.user?.id) return null
  return data.user.id
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as UpsertBody

    if (!body?.name) {
      return NextResponse.json({ error: "Missing name" }, { status: 400 })
    }

    const userId = await getUserIdFromAuthHeader(req)
    if (!userId) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 })
    }

    const supabase = getAdminClient()

    const row: Record<string, any> = {
      name: body.name,
      user_id: userId,
      furniture_type: body.furniture_type ?? "closet",
      dimensions: body.dimensions ?? null,
      materials: body.materials ?? null,
      configuration: body.configuration ?? null,
      model_config: body.model_config ?? null,
      updated_at: new Date().toISOString(),
    }

    if (body.id) {
      // Update existing
      const { data, error } = await supabase
        .from("furniture_configurations")
        .update(row)
        .eq("id", body.id)
        .select("id")
        .single()

      if (error) return NextResponse.json({ error: error.message }, { status: 400 })
      return NextResponse.json({ id: data.id })
    } else {
      // Create new
      const { data, error } = await supabase
        .from("furniture_configurations")
        .insert([{ ...row, created_at: new Date().toISOString() }])
        .select("id")
        .single()

      if (error) return NextResponse.json({ error: error.message }, { status: 400 })
      return NextResponse.json({ id: data.id })
    }
  } catch (err: any) {
    return NextResponse.json({ error: err?.message ?? "Unknown error" }, { status: 500 })
  }
}
