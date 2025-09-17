import { getSupabaseClient } from "@/utils/supabase-client"
import type { FurnitureConfig } from "@/types/config-types"

// Mock config for fallback
const mockConfigs: FurnitureConfig[] = [
  {
    id: "default",
    name: "Default Cabinet",
    width: 800,
    height: 600,
    depth: 400,
    material: "oak",
    finish: "natural",
    hasDoors: true,
    hasBackPanel: true,
    shelfCount: 2,
    doorStyle: "flat",
    hingeType: "blum",
    userId: "temp-user-id",
  },
]

export async function getConfigurations(userId = "temp-user-id"): Promise<FurnitureConfig[]> {
  try {
    const supabase = getSupabaseClient()
    const { data, error } = await supabase.from("configurations").select("*").eq("userId", userId)

    if (error) {
      console.error("Error fetching configurations:", error)
      return mockConfigs
    }

    return data as FurnitureConfig[]
  } catch (error) {
    console.error("Error fetching configurations:", error)
    return mockConfigs
  }
}

export async function getConfigurationById(id: string): Promise<FurnitureConfig | null> {
  try {
    const supabase = getSupabaseClient()
    const { data, error } = await supabase.from("configurations").select("*").eq("id", id).single()

    if (error) {
      console.error("Error fetching configuration:", error)
      return mockConfigs.find((c) => c.id === id) || null
    }

    return data as FurnitureConfig
  } catch (error) {
    console.error("Error fetching configuration:", error)
    return mockConfigs.find((c) => c.id === id) || null
  }
}

export async function createConfiguration(config: Omit<FurnitureConfig, "id">): Promise<FurnitureConfig | null> {
  try {
    const supabase = getSupabaseClient()
    const { data, error } = await supabase.from("configurations").insert([config]).select().single()

    if (error) {
      console.error("Error creating configuration:", error)
      return null
    }

    return data as FurnitureConfig
  } catch (error) {
    console.error("Error creating configuration:", error)
    return null
  }
}

export async function updateConfiguration(
  id: string,
  config: Partial<FurnitureConfig>,
): Promise<FurnitureConfig | null> {
  try {
    const supabase = getSupabaseClient()
    const { data, error } = await supabase.from("configurations").update(config).eq("id", id).select().single()

    if (error) {
      console.error("Error updating configuration:", error)
      return null
    }

    return data as FurnitureConfig
  } catch (error) {
    console.error("Error updating configuration:", error)
    return null
  }
}

export async function deleteConfiguration(id: string): Promise<boolean> {
  try {
    const supabase = getSupabaseClient()
    const { error } = await supabase.from("configurations").delete().eq("id", id)

    if (error) {
      console.error("Error deleting configuration:", error)
      return false
    }

    return true
  } catch (error) {
    console.error("Error deleting configuration:", error)
    return false
  }
}
