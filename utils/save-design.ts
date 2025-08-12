"use client"

import { getSupabaseClient } from "@/utils/supabase-client"

export type SaveDesignPayload = {
  id?: string
  name: string
  furniture_type?: string
  dimensions?: Record<string, any> | null
  materials?: Record<string, any> | null
  model_config?: Record<string, any> | null
  configuration?: Record<string, any> | null
}

export async function saveDesign(payload: SaveDesignPayload): Promise<{ id: string }> {
  const supabase = getSupabaseClient()
  const { data: sessionData, error: sessionError } = await supabase.auth.getSession()
  if (sessionError) throw sessionError

  const accessToken = sessionData?.session?.access_token
  if (!accessToken) {
    throw new Error("You must be signed in to save designs.")
  }

  const res = await fetch("/api/designs", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify(payload),
  })

  const json = await res.json()
  if (!res.ok) {
    throw new Error(json?.error || "Failed to save design")
  }
  return json
}
