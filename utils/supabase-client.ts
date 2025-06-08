import { createClient, type SupabaseClient } from "@supabase/supabase-js"

// Define a type for our client
type SupabaseClientType = SupabaseClient<any, any, any>

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

let supabaseInstance: SupabaseClientType | null = null

export function getSupabaseClient(): SupabaseClientType {
  if (supabaseInstance) return supabaseInstance

  // Validate environment variables
  if (!supabaseUrl) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL environment variable. Please check your environment configuration.",
    )
  }

  if (!supabaseAnonKey) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_ANON_KEY environment variable. Please check your environment configuration.",
    )
  }

  console.log("🔗 Creating Supabase client...")
  console.log("📍 URL:", supabaseUrl.substring(0, 30) + "...")
  console.log("🔑 Key:", supabaseAnonKey.substring(0, 20) + "...")

  try {
    // Create and cache the real Supabase client
    supabaseInstance = createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
      db: {
        schema: "public",
      },
      global: {
        headers: {
          "x-my-custom-header": "furniture-app",
        },
      },
    })

    console.log("✅ Supabase client created successfully")
    return supabaseInstance
  } catch (error) {
    console.error("❌ Error creating Supabase client:", error)
    throw new Error(`Failed to create Supabase client: ${error instanceof Error ? error.message : "Unknown error"}`)
  }
}

// Export the supabase client for backward compatibility
export const supabase = getSupabaseClient()

// Test connection function
export async function testSupabaseConnection(): Promise<{ success: boolean; message: string; details?: any }> {
  try {
    console.log("🧪 Testing Supabase connection...")

    const client = getSupabaseClient()

    // Test 1: Basic connection
    const { data, error } = await client.from("patterns").select("count", { count: "exact", head: true })

    if (error) {
      console.error("❌ Connection test failed:", error)
      return {
        success: false,
        message: `Connection failed: ${error.message}`,
        details: error,
      }
    }

    console.log("✅ Connection test successful")
    return {
      success: true,
      message: `Connected successfully. Found ${data || 0} patterns in database.`,
      details: { count: data },
    }
  } catch (error) {
    console.error("❌ Connection test error:", error)
    return {
      success: false,
      message: `Connection error: ${error instanceof Error ? error.message : "Unknown error"}`,
      details: error,
    }
  }
}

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
    const client = getSupabaseClient()
    const { data, error } = await client.auth.getSession()
    if (error) {
      console.error("Auth check error:", error)
      return false
    }
    return !!data.session
  } catch (error) {
    console.error("Error checking authentication:", error)
    return false
  }
}

// Get current user ID (with fallback for anonymous users)
export async function getCurrentUserId(): Promise<string> {
  try {
    const client = getSupabaseClient()
    const { data, error } = await client.auth.getSession()
    if (error) {
      console.error("Error getting session:", error)
      throw error
    }

    // Return the user ID if authenticated
    if (data.session?.user) {
      return data.session.user.id
    }

    // For anonymous users, use a temporary ID stored in localStorage
    if (typeof window !== "undefined") {
      let anonymousId = localStorage.getItem("anonymous_user_id")
      if (!anonymousId) {
        anonymousId = `anon_${Math.random().toString(36).substring(2, 15)}`
        localStorage.setItem("anonymous_user_id", anonymousId)
      }
      return anonymousId
    }

    // Fallback for SSR
    return `anon_${Math.random().toString(36).substring(2, 15)}`
  } catch (error) {
    console.error("Error getting current user ID:", error)
    // Fallback to a temporary anonymous ID
    return `anon_${Math.random().toString(36).substring(2, 15)}`
  }
}

// Save a furniture configuration
export async function saveConfiguration(config: SavedConfiguration): Promise<SavedConfiguration> {
  try {
    const client = getSupabaseClient()
    const userId = await getCurrentUserId()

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

    console.log("💾 Saving configuration:", {
      id: config.id,
      isUpdate: !!config.id,
      name: config.name,
      type: furnitureType,
    })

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
        console.error("❌ Error updating configuration:", error)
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
        console.error("❌ Error inserting configuration:", error)
        throw error
      }

      return data as SavedConfiguration
    }
  } catch (error) {
    console.error("❌ Error saving configuration:", error)
    throw error
  }
}

// Get all configurations for the current user
export async function getUserConfigurations(): Promise<SavedConfiguration[]> {
  try {
    const client = getSupabaseClient()
    const userId = await getCurrentUserId()

    const { data, error } = await client
      .from("furniture_configurations")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })

    if (error) {
      console.error("❌ Error getting user configurations:", error)
      throw error
    }

    return data as SavedConfiguration[]
  } catch (error) {
    console.error("❌ Error in getUserConfigurations:", error)
    return []
  }
}

// Get a specific configuration by ID
export async function getConfigurationById(id: string): Promise<SavedConfiguration | null> {
  try {
    const client = getSupabaseClient()
    const { data, error } = await client.from("furniture_configurations").select("*").eq("id", id).single()

    if (error) {
      console.error("❌ Error getting configuration by ID:", error)
      return null
    }

    return data as SavedConfiguration
  } catch (error) {
    console.error("❌ Error in getConfigurationById:", error)
    return null
  }
}

// Delete a configuration
export async function deleteConfiguration(id: string): Promise<void> {
  try {
    const client = getSupabaseClient()
    const { error } = await client.from("furniture_configurations").delete().eq("id", id)

    if (error) {
      console.error("❌ Error deleting configuration:", error)
      throw error
    }
  } catch (error) {
    console.error("❌ Error in deleteConfiguration:", error)
    throw error
  }
}
