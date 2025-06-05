import { getSupabaseClient } from "./supabase-client"
import { hasRole } from "./role-checker"

// Export the types directly in this file
export interface EdgeOption {
  id: string
  name: string
  description?: string
  price_per_meter: number
  compatible_materials: string[]
  images: { url: string; alt?: string }[]
  thumbnail_url?: string
  active: boolean
  metadata?: Record<string, any>
  created_at: string
  updated_at: string
  created_by: string
}

export interface EdgeOptionInput {
  name: string
  description?: string
  price_per_meter: number
  compatible_materials?: string[]
  images?: { url: string; alt?: string }[]
  thumbnail_url?: string
  active?: boolean
  metadata?: Record<string, any>
}

export async function createEdgeOption(option: EdgeOptionInput): Promise<EdgeOption | null> {
  try {
    console.log("=== Creating Edge Option ===")
    console.log("Input data:", JSON.stringify(option, null, 2))

    // Check database connection first
    const supabase = getSupabaseClient()
    const { data: connectionTest } = await supabase.from("edge_options").select("count").limit(1)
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
    })

    // Verify the user has admin rights with detailed logging
    console.log("Checking admin rights...")
    const isAdmin = await hasRole("admin")
    console.log("Admin check result:", isAdmin)

    // For setles.si users, bypass role check
    const isSetlesUser = session.user.email?.includes("@setles.si")
    console.log("Is setles.si user:", isSetlesUser)

    if (!isAdmin && !isSetlesUser) {
      throw new Error("Only administrators can create edge options")
    }

    const dataToInsert = {
      ...option,
      compatible_materials: option.compatible_materials || [],
      active: option.active !== false,
      created_by: session.user.id,
      updated_at: new Date().toISOString(),
    }

    console.log("Final data to insert:", JSON.stringify(dataToInsert, null, 2))

    const { data, error } = await supabase.from("edge_options").insert([dataToInsert]).select().single()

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

    console.log("Edge option created successfully:", data)
    return data as EdgeOption
  } catch (error) {
    console.error("=== Edge Option Creation Failed ===")
    console.error("Error:", error)
    throw error
  }
}

export async function getAllEdgeOptions(includeInactive = false): Promise<EdgeOption[]> {
  try {
    const supabase = getSupabaseClient()

    let query = supabase.from("edge_options").select("*").order("name")

    // Filter by active status if requested
    if (!includeInactive) {
      query = query.eq("active", true)
    }

    const { data, error } = await query

    if (error) {
      throw error
    }

    return data as EdgeOption[]
  } catch (error) {
    console.error("Error fetching edge options:", error)
    return []
  }
}

export async function getEdgeOptionById(id: string): Promise<EdgeOption | null> {
  try {
    const supabase = getSupabaseClient()

    const { data, error } = await supabase.from("edge_options").select("*").eq("id", id).single()

    if (error) {
      throw error
    }

    return data as EdgeOption
  } catch (error) {
    console.error(`Error fetching edge option with ID ${id}:`, error)
    return null
  }
}

export async function updateEdgeOption(id: string, updates: Partial<EdgeOptionInput>): Promise<EdgeOption | null> {
  try {
    // Verify the user has admin rights
    const isAdmin = await hasRole("admin")
    if (!isAdmin) {
      throw new Error("Only administrators can update edge options")
    }

    const supabase = getSupabaseClient()

    const { data, error } = await supabase
      .from("edge_options")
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

    return data as EdgeOption
  } catch (error) {
    console.error(`Error updating edge option with ID ${id}:`, error)
    return null
  }
}

export async function toggleEdgeOptionStatus(id: string, active: boolean): Promise<boolean> {
  try {
    // Verify the user has admin rights
    const isAdmin = await hasRole("admin")
    if (!isAdmin) {
      throw new Error("Only administrators can update edge option status")
    }

    const supabase = getSupabaseClient()

    const { error } = await supabase
      .from("edge_options")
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
    console.error(`Error toggling edge option status for ID ${id}:`, error)
    return false
  }
}

export async function deleteEdgeOption(id: string): Promise<boolean> {
  try {
    // Verify the user has admin rights
    const isAdmin = await hasRole("admin")
    if (!isAdmin) {
      throw new Error("Only administrators can delete edge options")
    }

    const supabase = getSupabaseClient()

    const { error } = await supabase.from("edge_options").delete().eq("id", id)

    if (error) {
      throw error
    }

    return true
  } catch (error) {
    console.error(`Error deleting edge option with ID ${id}:`, error)
    return false
  }
}

export async function uploadEdgeOptionImage(file: File, optionId: string): Promise<string | null> {
  try {
    // Verify the user has admin rights
    const isAdmin = await hasRole("admin")
    if (!isAdmin) {
      throw new Error("Only administrators can upload edge option images")
    }

    const supabase = getSupabaseClient()

    // Generate a unique file path
    const filePath = `edge-options/${optionId}/${Date.now()}-${file.name}`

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
    console.error("Error uploading edge option image:", error)
    return null
  }
}
