import { createClient, type SupabaseClient } from "@supabase/supabase-js"

// Define a type for our client that includes both the real client and mock client
type SupabaseClientType = SupabaseClient<any, any, any>

// Create a function to get the Supabase client
// This ensures we always return a valid client (real or mock)
let supabaseInstance: SupabaseClientType | null = null

export function getSupabaseClient(): SupabaseClientType {
  if (supabaseInstance) return supabaseInstance

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  // Check if environment variables are available
  if (!supabaseUrl || !supabaseAnonKey) {
    console.warn("⚠️ Supabase environment variables are missing. Using mock client.")
    console.log("Missing variables:")
    console.log("- NEXT_PUBLIC_SUPABASE_URL:", supabaseUrl ? "✅" : "❌")
    console.log("- NEXT_PUBLIC_SUPABASE_ANON_KEY:", supabaseAnonKey ? "✅" : "❌")
    console.log("📚 See ENVIRONMENT_SETUP.md for setup instructions")

    // Return a mock client for development/preview
    supabaseInstance = createMockClient() as unknown as SupabaseClientType
    return supabaseInstance
  }

  try {
    console.log("🔌 Creating Supabase client with URL:", supabaseUrl)
    // Create and cache the client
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
    // Fall back to mock client if real client fails
    console.warn("🔄 Falling back to mock client")
    supabaseInstance = createMockClient() as unknown as SupabaseClientType
    return supabaseInstance
  }
}

// Export the supabase client for backward compatibility
export const supabase = typeof window !== "undefined" ? getSupabaseClient() : null

// Create a mock client for development/preview
function createMockClient() {
  console.log("🎭 Using mock Supabase client")

  // This is a simplified mock that mimics the Supabase client interface
  const mockStorage: Record<string, any> = {
    users: [],
    profiles: [],
    furniture_configurations: [],
    patterns: [
      {
        id: "mock-pattern-1",
        name: "Oak Natural",
        description: "Natural oak wood finish",
        category: "solid-wood",
        color_hex: "#D2B48C",
        finish_type: "natural",
        price_factor: 1.2,
        active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
      {
        id: "mock-pattern-2",
        name: "Pine Stained",
        description: "Stained pine wood",
        category: "solid-wood",
        color_hex: "#8B4513",
        finish_type: "stained",
        price_factor: 1.0,
        active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
      {
        id: "mock-pattern-3",
        name: "White Laminate",
        description: "Clean white laminate finish",
        category: "laminate",
        color_hex: "#FFFFFF",
        finish_type: "laminate",
        price_factor: 0.8,
        active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
    ],
    edge_options: [
      {
        id: "mock-edge-1",
        name: "PVC Edge Banding",
        description: "Standard PVC edge banding",
        price_per_meter: 2.5,
        active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
      {
        id: "mock-edge-2",
        name: "Wood Veneer Edge",
        description: "Real wood veneer edge banding",
        price_per_meter: 5.0,
        active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
    ],
    orders: [
      {
        id: "mock-order-1",
        status: "pending",
        total_amount: 299.99,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
      {
        id: "mock-order-2",
        status: "processing",
        total_amount: 459.99,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
    ],
  }

  return {
    auth: {
      getSession: async () => ({ data: { session: null }, error: null }),
      getUser: async () => ({ data: { user: null }, error: null }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } }),
      signOut: async () => ({ error: null }),
      signInWithOAuth: async (params: any) => {
        console.log("🎭 Mock OAuth sign in:", params)
        return { data: {}, error: null }
      },
      updateUser: async (params: any) => {
        console.log("🎭 Mock update user:", params)
        return { data: {}, error: null }
      },
      resetPasswordForEmail: async (email: string) => {
        console.log("🎭 Mock reset password for:", email)
        return { data: {}, error: null }
      },
      signUp: async (params: any) => {
        console.log("🎭 Mock sign up:", params)
        const user = {
          id: `mock-${Date.now()}`,
          email: params.email,
          user_metadata: params.options?.data || {},
        }
        mockStorage.users.push(user)
        return {
          data: {
            user,
            session: {
              access_token: "mock-token",
              refresh_token: "mock-refresh-token",
              user,
            },
          },
          error: null,
        }
      },
      signInWithPassword: async (params: any) => {
        console.log("🎭 Mock sign in:", params)
        const user = mockStorage.users.find((u: any) => u.email === params.email)
        if (!user) {
          return { data: { session: null, user: null }, error: { message: "Invalid login credentials" } }
        }
        return {
          data: {
            session: {
              access_token: "mock-token",
              refresh_token: "mock-refresh-token",
              user,
            },
            user,
          },
          error: null,
        }
      },
    },
    from: (table: string) => ({
      select: (fields = "*") => {
        const mockQuery = {
          eq: (field: string, value: any) => ({
            single: async () => {
              const item = mockStorage[table]?.find((item: any) => item[field] === value)
              return { data: item || null, error: null }
            },
            order: (orderField: string, params: any) => ({
              data: mockStorage[table]?.filter((item: any) => item[field] === value) || [],
              error: null,
            }),
          }),
          order: (orderField: string, params: any) => ({
            data: mockStorage[table] || [],
            error: null,
          }),
          limit: (count: number) => ({
            data: (mockStorage[table] || []).slice(0, count),
            error: null,
          }),
          // Add the missing methods for the test
          then: async (callback: any) => {
            const data = mockStorage[table] || []
            return callback({ data, error: null, count: data.length })
          },
        }

        // Return a promise-like object for direct awaiting
        return Object.assign(
          Promise.resolve({ data: mockStorage[table] || [], error: null, count: (mockStorage[table] || []).length }),
          mockQuery,
        )
      },
      insert: (data: any) => ({
        select: (fields = "*") => ({
          single: async () => {
            const newItem = { id: `mock-${Date.now()}`, ...data }
            mockStorage[table] = [...(mockStorage[table] || []), newItem]
            return { data: newItem, error: null }
          },
        }),
      }),
      upsert: (data: any) => ({
        select: (fields = "*") => ({
          single: async () => {
            const records = mockStorage[table] || []
            const existingIndex = records.findIndex((item: any) => item.id === data.id)

            if (existingIndex >= 0) {
              records[existingIndex] = { ...records[existingIndex], ...data }
            } else {
              records.push({ id: `mock-${Date.now()}`, ...data })
            }

            mockStorage[table] = records
            return { data: data, error: null }
          },
        }),
      }),
      delete: () => ({
        eq: async (field: string, value: any) => {
          mockStorage[table] = (mockStorage[table] || []).filter((item: any) => item[field] !== value)
          return { error: null }
        },
      }),
    }),
    storage: {
      from: (bucket: string) => ({
        upload: async (path: string, file: File) => {
          console.log(`🎭 Mock upload to ${bucket}/${path}`)
          return { data: { path }, error: null }
        },
        getPublicUrl: (path: string) => ({
          data: { publicUrl: `https://mock-storage.com/${bucket}/${path}` },
        }),
        remove: async (paths: string[]) => {
          console.log(`🎭 Mock remove from ${bucket}:`, paths)
          return { data: {}, error: null }
        },
      }),
    },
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
  // Additional properties that might be included in configurations
  compartment_doors?: any[]
  back_panel_config?: {
    inset?: boolean
    thickness?: number
    noOffset?: boolean
  }
  configuration?: any // Added to store additional configuration data
}

// Check if user is authenticated
export async function isAuthenticated(): Promise<boolean> {
  try {
    const client = getSupabaseClient()
    const { data, error } = await client.auth.getSession()
    if (error) throw error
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
    if (error) throw error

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
      // Try to extract from model_config
      if (config.model_config?.type) {
        furnitureType = config.model_config.type
      }
      // Or from name
      else if (config.name) {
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

    console.log("Saving configuration:", {
      id: config.id,
      isUpdate: !!config.id,
      name: config.name,
      type: furnitureType,
    })

    // Extract configuration from the object and prepare the database record
    const { configuration, ...restOfConfig } = config
    const configToSave = {
      ...restOfConfig,
      user_id: userId,
      furniture_type: furnitureType,
      // Ensure configuration is properly formatted as JSONB
      configuration: configuration || {},
    }

    // Check if this is an update (has ID) or a new record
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
  try {
    const client = getSupabaseClient()
    const userId = await getCurrentUserId()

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

// COMPLETELY REWRITTEN TEST CONNECTION FUNCTION
export async function testSupabaseConnection(): Promise<{ success: boolean; message: string; details?: any }> {
  try {
    console.log("🧪 Testing Supabase connection...")

    // Check if we have environment variables first
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

    if (!supabaseUrl || !supabaseAnonKey) {
      return {
        success: false,
        message: "Environment variables missing - using mock client",
        details: {
          hasUrl: !!supabaseUrl,
          hasKey: !!supabaseAnonKey,
          type: "mock",
        },
      }
    }

    // Get the client
    const client = getSupabaseClient()

    // Try a simple query that should work on any Supabase instance
    try {
      // First, try to query the auth users (this should always be available)
      const { data: authData, error: authError } = await client.auth.getSession()

      if (authError && authError.message.includes("Invalid API key")) {
        return {
          success: false,
          message: "Invalid API key - check your Supabase credentials",
          details: { error: authError.message },
        }
      }

      // Try to query a simple table - if patterns doesn't exist, that's ok
      const { data, error } = await client.from("patterns").select("id").limit(1)

      if (error) {
        // If it's a table doesn't exist error, that's actually a successful connection
        if (error.code === "42P01" || error.message.includes("does not exist")) {
          return {
            success: true,
            message: "Connected successfully - patterns table needs to be created",
            details: {
              connection: "success",
              tableExists: false,
              errorCode: error.code,
            },
          }
        }

        // Other errors might indicate connection issues
        return {
          success: false,
          message: `Database error: ${error.message}`,
          details: error,
        }
      }

      // If we get here, everything is working
      return {
        success: true,
        message: `Connected successfully - found patterns table with ${data?.length || 0} records`,
        details: {
          connection: "success",
          tableExists: true,
          recordCount: data?.length || 0,
        },
      }
    } catch (queryError) {
      return {
        success: false,
        message: `Connection failed: ${queryError instanceof Error ? queryError.message : "Unknown error"}`,
        details: queryError,
      }
    }
  } catch (error) {
    console.error("❌ Connection test error:", error)
    return {
      success: false,
      message: `Test failed: ${error instanceof Error ? error.message : "Unknown error"}`,
      details: error,
    }
  }
}
