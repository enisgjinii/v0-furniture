import { createClient, type SupabaseClient } from "@supabase/supabase-js"
import { ENV_CONFIG, isSupabaseConfigured } from "@/lib/env-check"

// Define a type for our client
type SupabaseClientType = SupabaseClient<any, any, any>

// Create a function to get the Supabase client
let supabaseInstance: SupabaseClientType | null = null

export function getSupabaseClient(): SupabaseClientType {
  if (supabaseInstance) return supabaseInstance

  // Require environment variables - no fallback to mock
  if (!isSupabaseConfigured()) {
    throw new Error(
      "Supabase configuration is missing. Please set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY environment variables.",
    )
  }

  try {
    // Create and cache the client
    supabaseInstance = createClient(ENV_CONFIG.SUPABASE_URL, ENV_CONFIG.SUPABASE_ANON_KEY)
    return supabaseInstance
  } catch (error) {
    console.error("❌ Error creating Supabase client:", error)
    throw new Error(`Failed to create Supabase client: ${error instanceof Error ? error.message : "Unknown error"}`)
  }
}

// Export the supabase client - only create on client side
export const supabase =
  typeof window !== "undefined"
    ? (() => {
        try {
          return getSupabaseClient()
        } catch (error) {
          console.error("Supabase client initialization failed:", error)
          return null
        }
      })()
    : null

// Interface for saved configuration
export interface SavedConfiguration {
  id?: string
  user_id?: string
  name: string
  furniture_type?: string
  model_config?: any
  dimensions?: any
  materials?: any
  pattern_id?: string
  preview_url?: string
  created_at?: string
  updated_at?: string
  compartment_doors?: any[]
  back_panel_config?: {
    inset?: boolean
    thickness?: number
    noOffset?: boolean
  }
  configuration?: any
}

// Check if user is authenticated
export async function isAuthenticated(): Promise<boolean> {
  try {
    if (!isSupabaseConfigured()) {
      return false
    }

    const client = getSupabaseClient()
    const { data, error } = await client.auth.getSession()
    if (error) throw error
    return !!data.session
  } catch (error) {
    console.error("Error checking authentication:", error)
    return false
  }
}

// Get current user ID
export async function getCurrentUserId(): Promise<string | null> {
  try {
    if (!isSupabaseConfigured()) {
      return null
    }

    const client = getSupabaseClient()
    const { data, error } = await client.auth.getSession()
    if (error) throw error

    return data.session?.user?.id || null
  } catch (error) {
    console.error("Error getting current user ID:", error)
    return null
  }
}

// Save a furniture configuration
export async function saveConfiguration(config: SavedConfiguration): Promise<SavedConfiguration> {
  if (!isSupabaseConfigured()) {
    throw new Error("Database not configured. Cannot save configuration.")
  }

  try {
    const client = getSupabaseClient()
    const userId = await getCurrentUserId()

    if (!userId) {
      throw new Error("User must be authenticated to save configurations")
    }

    // Extract furniture type from model_config or name if not specified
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
      // Update existing record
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
      // Insert new record
      const { data, error } = await client
        .from("furniture_configurations")
        .insert({
          ...configToSave,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .select()
        .single()

      if (error) {
        console.error("Error inserting configuration:", error)
        throw error
      }

      return data as SavedConfiguration
    }
  } catch (error) {
    console.error("Error saving configuration:", error)
    throw error
  }
}

// Get all configurations for the current user
export async function getUserConfigurations(): Promise<SavedConfiguration[]> {
  if (!isSupabaseConfigured()) {
    return []
  }

  try {
    const client = getSupabaseClient()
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

// Get a specific configuration by ID
export async function getConfigurationById(id: string): Promise<SavedConfiguration | null> {
  if (!isSupabaseConfigured()) {
    return null
  }

  try {
    const client = getSupabaseClient()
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

// Delete a configuration
export async function deleteConfiguration(id: string): Promise<void> {
  if (!isSupabaseConfigured()) {
    throw new Error("Database not configured. Cannot delete configuration.")
  }

  try {
    const client = getSupabaseClient()
    const { error } = await client.from("furniture_configurations").delete().eq("id", id)

    if (error) throw error
  } catch (error) {
    console.error("Error deleting configuration:", error)
    throw error
  }
}

// Test connection function
export async function testSupabaseConnection(): Promise<{ success: boolean; message: string; details?: any }> {
  if (!isSupabaseConfigured()) {
    return {
      success: false,
      message: "Supabase environment variables are not configured",
      details: {
        NEXT_PUBLIC_SUPABASE_URL: !!ENV_CONFIG.SUPABASE_URL,
        NEXT_PUBLIC_SUPABASE_ANON_KEY: !!ENV_CONFIG.SUPABASE_ANON_KEY,
      },
    }
  }

  try {
    const client = getSupabaseClient()

    // Test basic connection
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

// Get patterns from database
export async function getPatterns() {
  if (!isSupabaseConfigured()) {
    return []
  }

  try {
    const client = getSupabaseClient()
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

// Get edge options from database
export async function getEdgeOptions() {
  if (!isSupabaseConfigured()) {
    return []
  }

  try {
    const client = getSupabaseClient()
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
