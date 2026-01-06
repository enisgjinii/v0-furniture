import { createBrowserClient } from "@supabase/ssr"
import type { BackPanelConfig, CompartmentDoor, Dimensions } from "@/types/furniture-types"

// Declare SavedConfiguration type
export type SavedConfiguration = {
  id?: string
  user_id?: string
  furniture_type: string
  configuration?: Record<string, unknown>
  created_at?: string
  updated_at?: string
  model_config?: { type?: string }
  name?: string
  dimensions?: Dimensions
  material_category?: string
  material_option?: string
  pattern_id?: string | null
  finish?: string
  has_doors?: boolean
  shelf_count?: number
  door_config?: string
  door_direction?: string
  has_mounting_strip?: boolean
  column_count?: number
  compartment_doors?: CompartmentDoor[]
  back_panel_config?: BackPanelConfig
}

let supabaseClient: ReturnType<typeof createBrowserClient> | null = null

export function createClient() {
  // Return null during SSR/build instead of throwing
  if (typeof window === "undefined") {
    return null
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  if (!supabaseUrl || !supabaseAnonKey) {
    console.error("Missing Supabase environment variables")
    return null
  }

  return createBrowserClient(supabaseUrl, supabaseAnonKey)
}

export function getSupabaseClient() {
  if (typeof window === "undefined") {
    return null as any
  }

  if (!supabaseClient) {
    supabaseClient = createClient()
  }
  return supabaseClient
}

export const supabase = {
  get auth() {
    const client = getSupabaseClient()
    if (!client) return null as any
    return client.auth
  },
  get from() {
    const client = getSupabaseClient()
    if (!client) return (() => null) as any
    return client.from.bind(client)
  },
  get storage() {
    const client = getSupabaseClient()
    if (!client) return null as any
    return client.storage
  },
  get functions() {
    const client = getSupabaseClient()
    if (!client) return null as any
    return client.functions
  },
  get channel() {
    const client = getSupabaseClient()
    if (!client) return (() => null) as any
    return client.channel.bind(client)
  },
  get removeChannel() {
    const client = getSupabaseClient()
    if (!client) return (() => null) as any
    return client.removeChannel.bind(client)
  },
  get removeAllChannels() {
    const client = getSupabaseClient()
    if (!client) return (() => null) as any
    return client.removeAllChannels.bind(client)
  },
}

export async function getCurrentUser() {
  const client = getSupabaseClient()
  if (!client) return null

  const {
    data: { user },
    error,
  } = await client.auth.getUser()
  if (error) {
    console.error("Error getting current user:", error)
    return null
  }
  return user
}

export async function isAuthenticated(): Promise<boolean> {
  const user = await getCurrentUser()
  return !!user
}

export async function getCurrentUserId(): Promise<string | null> {
  try {
    const user = await getCurrentUser()
    return user?.id || null
  } catch (error) {
    console.error("Error getting current user ID:", error)
    return null
  }
}

export async function saveConfiguration(config: SavedConfiguration): Promise<SavedConfiguration> {
  try {
    const client = getSupabaseClient()
    if (!client) {
      throw new Error("Supabase client not available")
    }

    const userId = await getCurrentUserId()

    if (!userId) {
      throw new Error("User must be authenticated to save configurations")
    }

    let furnitureType = config.furniture_type

    if (!furnitureType) {
      if (config.model_config?.type) {
        furnitureType = config.model_config.type
      } else if (config.name) {
        const name = config.name.toLowerCase()
        if (name.includes("table")) furnitureType = "table"
        else if (name.includes("chair")) furnitureType = "chair"
        else if (name.includes("shelf") || name.includes("bookcase")) furnitureType = "shelf"
        else if (name.includes("cabinet")) furnitureType = "cabinet"
        else if (name.includes("desk")) furnitureType = "desk"
        else furnitureType = "furniture"
      } else {
        furnitureType = "furniture"
      }
    }

    const { configuration, ...restOfConfig } = config
    const configToSave = {
      ...restOfConfig,
      user_id: userId,
      furniture_type: furnitureType,
      configuration: configuration || {},
    }

    if (config.id) {
      const { data, error } = await client
        .from("furniture_configurations")
        .update({
          ...configToSave,
          updated_at: new Date().toISOString(),
        })
        .eq("id", config.id)
        .select()
        .single()

      if (error) {
        console.error("Error updating configuration:", error)
        throw error
      }

      return data as SavedConfiguration
    } else {
      const { data, error } = await client
        .from("furniture_configurations")
        .insert({
          ...configToSave,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .select()
        .single()

      if (error) throw error

      return data as SavedConfiguration
    }
  } catch (error) {
    console.error("Error saving configuration:", error)
    throw error
  }
}

export async function getUserConfigurations(): Promise<SavedConfiguration[]> {
  try {
    const client = getSupabaseClient()
    if (!client) return []

    const userId = await getCurrentUserId()

    if (!userId) {
      return []
    }

    const { data, error } = await client
      .from("furniture_configurations")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })

    if (error) throw error

    return data as SavedConfiguration[]
  } catch (error) {
    console.error("Error getting user configurations:", error)
    return []
  }
}

export async function getConfigurationById(id: string): Promise<SavedConfiguration | null> {
  try {
    const client = getSupabaseClient()
    if (!client) return null

    const { data, error } = await client.from("furniture_configurations").select("*").eq("id", id).single()

    if (error) {
      console.error("Error getting configuration by ID:", error)
      return null
    }

    return data as SavedConfiguration
  } catch (error) {
    console.error("Error in getConfigurationById:", error)
    return null
  }
}

export async function deleteConfiguration(id: string): Promise<void> {
  try {
    const client = getSupabaseClient()
    if (!client) {
      throw new Error("Supabase client not available")
    }

    const { error } = await client.from("furniture_configurations").delete().eq("id", id)

    if (error) throw error
  } catch (error) {
    console.error("Error deleting configuration:", error)
    throw error
  }
}

export async function testSupabaseConnection(): Promise<{ success: boolean; message: string; details?: any }> {
  try {
    const client = getSupabaseClient()
    if (!client) {
      return {
        success: false,
        message: "Supabase client not available (running on server)",
      }
    }

    const { data, error } = await client.from("patterns").select("count", { count: "exact", head: true })

    if (error) {
      return {
        success: false,
        message: `Connection failed: ${error.message}`,
        details: error,
      }
    }

    return {
      success: true,
      message: `Connected successfully. Found ${data || 0} patterns in database.`,
      details: { count: data },
    }
  } catch (error) {
    return {
      success: false,
      message: `Connection error: ${error instanceof Error ? error.message : "Unknown error"}`,
      details: error,
    }
  }
}

export async function getPatterns() {
  try {
    const client = getSupabaseClient()
    if (!client) return []

    const { data, error } = await client.from("patterns").select("*").eq("active", true).order("name")

    if (error) {
      console.error("Error fetching patterns:", error)
      return []
    }

    return data || []
  } catch (error) {
    console.error("Error in getPatterns:", error)
    return []
  }
}

export async function getEdgeOptions() {
  try {
    const client = getSupabaseClient()
    if (!client) return []

    const { data, error } = await client.from("edge_options").select("*").eq("active", true).order("name")

    if (error) {
      console.error("Error fetching edge options:", error)
      return []
    }

    return data || []
  } catch (error) {
    console.error("Error in getEdgeOptions:", error)
    return []
  }
}
