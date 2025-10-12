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
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  if (typeof window !== "undefined" && process.env.NODE_ENV === "development") {
    console.log("[supabase-client] Environment check:", {
      hasUrl: !!supabaseUrl,
      hasKey: !!supabaseAnonKey,
      urlLength: supabaseUrl?.length || 0,
      keyLength: supabaseAnonKey?.length || 0,
      nodeEnv: process.env.NODE_ENV,
    })
  }

  if (!supabaseUrl || !supabaseAnonKey) {
    console.warn("Supabase environment variables not found. Some features may not work.")
    console.warn("Required variables: NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY")

    return {
      auth: {
        getUser: () =>
          Promise.resolve({
            data: { user: null },
            error: new Error(
              "Authentication unavailable - Supabase not configured. Please check environment variables.",
            ),
          }),
        getSession: () =>
          Promise.resolve({
            data: { session: null },
            error: new Error("Authentication unavailable - Supabase not configured"),
          }),
        signInWithPassword: () =>
          Promise.resolve({
            data: null,
            error: new Error("Sign in unavailable - Supabase not configured"),
          }),
        signInWithOAuth: () =>
          Promise.resolve({
            error: new Error("OAuth sign in unavailable - Supabase not configured"),
          }),
        signUp: () =>
          Promise.resolve({
            data: null,
            error: new Error("Sign up unavailable - Supabase not configured"),
          }),
        signOut: () =>
          Promise.resolve({
            error: new Error("Sign out unavailable - Supabase not configured"),
          }),
        onAuthStateChange: () => ({
          data: { subscription: { unsubscribe: () => {} } },
        }),
      },
      from: () => ({
        select: () => ({
          eq: () => ({
            single: () =>
              Promise.resolve({
                data: null,
                error: new Error("Database unavailable - Supabase not configured"),
              }),
            order: () =>
              Promise.resolve({
                data: [],
                error: new Error("Database unavailable - Supabase not configured"),
              }),
          }),
        }),
        insert: () => ({
          select: () => ({
            single: () =>
              Promise.resolve({
                data: null,
                error: new Error("Database unavailable - Supabase not configured"),
              }),
          }),
        }),
        update: () => ({
          eq: () => ({
            select: () => ({
              single: () =>
                Promise.resolve({
                  data: null,
                  error: new Error("Database unavailable - Supabase not configured"),
                }),
            }),
          }),
        }),
        delete: () => ({
          eq: () =>
            Promise.resolve({
              error: new Error("Database unavailable - Supabase not configured"),
            }),
        }),
      }),
    } as any
  }

  if (typeof window !== "undefined" && process.env.NODE_ENV === "development") {
    console.log("[supabase-client] ✅ Supabase configured successfully")
  }

  return createBrowserClient(supabaseUrl, supabaseAnonKey)
}

export function getSupabaseClient() {
  if (!supabaseClient) {
    supabaseClient = createClient()
  }
  return supabaseClient
}

export const supabase = getSupabaseClient()

export async function getCurrentUser() {
  const {
    data: { user },
    error,
  } = await getSupabaseClient().auth.getUser()
  if (error) {
    console.error("Error getting current user:", error)
    return null
  }
  return user
}

// Helper function to check if user is authenticated
export async function isAuthenticated(): Promise<boolean> {
  const user = await getCurrentUser()
  return !!user
}

// Get current user ID
export async function getCurrentUserId(): Promise<string | null> {
  try {
    const user = await getCurrentUser()
    return user?.id || null
  } catch (error) {
    console.error("Error getting current user ID:", error)
    return null
  }
}

// Save a furniture configuration
export async function saveConfiguration(config: SavedConfiguration): Promise<SavedConfiguration> {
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

      if (error) throw error

      return data as SavedConfiguration
    }
  } catch (error) {
    console.error("Error saving configuration:", error)
    throw error
  }
}

// Get all configurations for the current user
export async function getUserConfigurations(): Promise<SavedConfiguration[]> {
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
