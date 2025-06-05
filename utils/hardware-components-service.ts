import { getSupabaseClient } from "./supabase-client"
import { hasRole } from "./role-checker"

// Export the types directly in this file
export interface HardwareComponent {
  id: string
  type: string // 'handle', 'hinge', 'slider', 'leg', etc.
  name: string
  description?: string
  specifications: Record<string, any>
  price: number
  model_url?: string
  images: { url: string; alt?: string }[]
  thumbnail_url?: string
  inventory_count: number
  wait_time_days: number
  active: boolean
  metadata?: Record<string, any>
  created_at: string
  updated_at: string
  created_by: string
}

export interface HardwareComponentInput {
  type: string
  name: string
  description?: string
  specifications: Record<string, any>
  price: number
  model_url?: string
  images?: { url: string; alt?: string }[]
  thumbnail_url?: string
  inventory_count?: number
  wait_time_days?: number
  active?: boolean
  metadata?: Record<string, any>
}

export async function createHardwareComponent(component: HardwareComponentInput): Promise<HardwareComponent | null> {
  try {
    console.log("=== Creating Hardware Component ===")
    console.log("Input data:", JSON.stringify(component, null, 2))

    // Check database connection first
    const supabase = getSupabaseClient()
    const { data: connectionTest } = await supabase.from("hardware_components").select("count").limit(1)
    console.log("Database connection test result:", connectionTest)

    // Get the current user
    const {
      data: { session },
      error: sessionError,
    } = await supabase.auth.getSession()

    if (sessionError) {
      console.error("Session error:", sessionError)
      throw new Error(`Session error: ${sessionError.message}`)
    }

    if (!session) {
      console.error("No session found")
      throw new Error("User not authenticated")
    }

    console.log("User session:", {
      userId: session.user.id,
      email: session.user.email,
      userMetadata: session.user.user_metadata,
      appMetadata: session.user.app_metadata,
    })

    // Verify the user has admin rights with detailed logging
    console.log("Checking admin rights...")
    const isAdmin = await hasRole("admin")
    console.log("Admin check result:", isAdmin)

    // For setles.si users, bypass role check
    const isSetlesUser = session.user.email?.includes("@setles.si")
    console.log("Is setles.si user:", isSetlesUser)

    if (!isAdmin && !isSetlesUser) {
      throw new Error("Only administrators can create hardware components")
    }

    const dataToInsert = {
      ...component,
      inventory_count: component.inventory_count || 0,
      wait_time_days: component.wait_time_days || 5,
      active: component.active !== false,
      created_by: session.user.id,
      updated_at: new Date().toISOString(),
    }

    console.log("Final data to insert:", JSON.stringify(dataToInsert, null, 2))

    const { data, error } = await supabase.from("hardware_components").insert([dataToInsert]).select().single()

    if (error) {
      console.error("Database insert error:", error)
      console.error("Error details:", {
        message: error.message,
        details: error.details,
        hint: error.hint,
        code: error.code,
      })
      throw new Error(`Database error: ${error.message}`)
    }

    console.log("Hardware component created successfully:", data)
    return data as HardwareComponent
  } catch (error) {
    console.error("=== Hardware Component Creation Failed ===")
    console.error("Error:", error)
    throw error
  }
}

export async function getAllHardwareComponents(includeInactive = false): Promise<HardwareComponent[]> {
  try {
    const supabase = getSupabaseClient()

    let query = supabase.from("hardware_components").select("*").order("name")

    // Filter by active status if requested
    if (!includeInactive) {
      query = query.eq("active", true)
    }

    const { data, error } = await query

    if (error) {
      throw error
    }

    return data as HardwareComponent[]
  } catch (error) {
    console.error("Error fetching hardware components:", error)
    return []
  }
}

export async function getHardwareComponentsByType(type: string, includeInactive = false): Promise<HardwareComponent[]> {
  try {
    const supabase = getSupabaseClient()

    let query = supabase.from("hardware_components").select("*").eq("type", type).order("name")

    // Filter by active status if requested
    if (!includeInactive) {
      query = query.eq("active", true)
    }

    const { data, error } = await query

    if (error) {
      throw error
    }

    return data as HardwareComponent[]
  } catch (error) {
    console.error(`Error fetching hardware components of type ${type}:`, error)
    return []
  }
}

export async function getHardwareComponentById(id: string): Promise<HardwareComponent | null> {
  try {
    const supabase = getSupabaseClient()

    const { data, error } = await supabase.from("hardware_components").select("*").eq("id", id).single()

    if (error) {
      throw error
    }

    return data as HardwareComponent
  } catch (error) {
    console.error(`Error fetching hardware component with ID ${id}:`, error)
    return null
  }
}

export async function updateHardwareComponent(
  id: string,
  updates: Partial<HardwareComponentInput>,
): Promise<HardwareComponent | null> {
  try {
    // Verify the user has admin rights
    const isAdmin = await hasRole("admin")
    if (!isAdmin) {
      throw new Error("Only administrators can update hardware components")
    }

    const supabase = getSupabaseClient()

    const { data, error } = await supabase
      .from("hardware_components")
      .update({
        ...updates,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single()

    if (error) {
      throw error
    }

    return data as HardwareComponent
  } catch (error) {
    console.error(`Error updating hardware component with ID ${id}:`, error)
    return null
  }
}

export async function updateInventory(id: string, count: number): Promise<boolean> {
  try {
    // Verify the user has admin or operator rights
    const isAdmin = await hasRole("admin")
    const isOperator = await hasRole("operator")

    if (!isAdmin && !isOperator) {
      throw new Error("Only administrators or operators can update inventory")
    }

    const supabase = getSupabaseClient()

    const { error } = await supabase
      .from("hardware_components")
      .update({
        inventory_count: count,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)

    if (error) {
      throw error
    }

    return true
  } catch (error) {
    console.error(`Error updating inventory for hardware component with ID ${id}:`, error)
    return false
  }
}

export async function toggleHardwareComponentStatus(id: string, active: boolean): Promise<boolean> {
  try {
    // Verify the user has admin rights
    const isAdmin = await hasRole("admin")
    if (!isAdmin) {
      throw new Error("Only administrators can update hardware component status")
    }

    const supabase = getSupabaseClient()

    const { error } = await supabase
      .from("hardware_components")
      .update({
        active,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)

    if (error) {
      throw error
    }

    return true
  } catch (error) {
    console.error(`Error toggling hardware component status for ID ${id}:`, error)
    return false
  }
}

export async function deleteHardwareComponent(id: string): Promise<boolean> {
  try {
    // Verify the user has admin rights
    const isAdmin = await hasRole("admin")
    if (!isAdmin) {
      throw new Error("Only administrators can delete hardware components")
    }

    const supabase = getSupabaseClient()

    const { error } = await supabase.from("hardware_components").delete().eq("id", id)

    if (error) {
      throw error
    }

    return true
  } catch (error) {
    console.error(`Error deleting hardware component with ID ${id}:`, error)
    return false
  }
}

export async function uploadHardwareComponentImage(file: File, componentId: string): Promise<string | null> {
  try {
    // Verify the user has admin rights
    const isAdmin = await hasRole("admin")
    if (!isAdmin) {
      throw new Error("Only administrators can upload hardware component images")
    }

    const supabase = getSupabaseClient()

    // Generate a unique file path
    const filePath = `hardware-components/${componentId}/${Date.now()}-${file.name}`

    // Upload the file to storage
    const { data, error } = await supabase.storage.from("product-images").upload(filePath, file, {
      upsert: false,
      contentType: file.type,
    })

    if (error) {
      throw error
    }

    // Get public URL
    const {
      data: { publicUrl },
    } = supabase.storage.from("product-images").getPublicUrl(data.path)

    return publicUrl
  } catch (error) {
    console.error("Error uploading hardware component image:", error)
    return null
  }
}

export async function uploadHardwareComponentModel(file: File, componentId: string): Promise<string | null> {
  try {
    // Verify the user has admin rights
    const isAdmin = await hasRole("admin")
    if (!isAdmin) {
      throw new Error("Only administrators can upload hardware component models")
    }

    const supabase = getSupabaseClient()

    // Generate a unique file path
    const filePath = `hardware-models/${componentId}/${Date.now()}-${file.name}`

    // Upload the file to storage
    const { data, error } = await supabase.storage.from("product-models").upload(filePath, file, {
      upsert: false,
      contentType: file.type,
    })

    if (error) {
      throw error
    }

    // Get public URL
    const {
      data: { publicUrl },
    } = supabase.storage.from("product-models").getPublicUrl(data.path)

    return publicUrl
  } catch (error) {
    console.error("Error uploading hardware component model:", error)
    return null
  }
}
