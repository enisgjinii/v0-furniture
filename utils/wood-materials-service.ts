import { getSupabaseClient } from "@/lib/supabase"
import { hasRole } from "@/utils/role-utils"

// Export the types directly in this file
export interface Dimension {
  width: number
  height: number
  thickness: number
}

export interface WoodMaterial {
  id: string
  name: string
  description?: string
  material_type: string
  available_dimensions: Dimension[]
  edge_options: any[] // Reference to edge options
  base_price: number
  price_per_sqm: number
  images: { url: string; alt?: string }[]
  thumbnail_url?: string
  wait_time_days: number
  active: boolean
  metadata?: Record<string, any>
  created_at: string
  updated_at: string
  created_by: string
}

export interface WoodMaterialInput {
  name: string
  description?: string
  material_type: string
  available_dimensions: Dimension[]
  edge_options?: any[]
  base_price: number
  price_per_sqm: number
  images?: { url: string; alt?: string }[]
  thumbnail_url?: string
  wait_time_days?: number
  active?: boolean
  metadata?: Record<string, any>
}

export async function createWoodMaterial(material: WoodMaterialInput): Promise<WoodMaterial | null> {
  try {
    console.log("=== Creating Wood Material ===")
    console.log("Input data:", JSON.stringify(material, null, 2))

    // Check database connection first
    const supabase = getSupabaseClient()
    const { data: connectionTest } = await supabase.from("wood_materials").select("count").limit(1)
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
      throw new Error("Only administrators can create wood materials")
    }

    const dataToInsert = {
      ...material,
      wait_time_days: material.wait_time_days || 5,
      active: material.active !== false,
      created_by: session.user.id,
      updated_at: new Date().toISOString(),
    }

    console.log("Final data to insert:", JSON.stringify(dataToInsert, null, 2))

    const { data, error } = await supabase.from("wood_materials").insert([dataToInsert]).select().single()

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

    console.log("Wood material created successfully:", data)
    return data as WoodMaterial
  } catch (error) {
    console.error("=== Wood Material Creation Failed ===")
    console.error("Error:", error)
    throw error
  }
}

export async function getAllWoodMaterials(includeInactive = false): Promise<WoodMaterial[]> {
  try {
    const supabase = getSupabaseClient()

    let query = supabase.from("wood_materials").select("*").order("name")

    // Filter by active status if requested
    if (!includeInactive) {
      query = query.eq("active", true)
    }

    const { data, error } = await query

    if (error) {
      throw error
    }

    return data as WoodMaterial[]
  } catch (error) {
    console.error("Error fetching wood materials:", error)
    return []
  }
}

export async function getWoodMaterialById(id: string): Promise<WoodMaterial | null> {
  try {
    const supabase = getSupabaseClient()

    const { data, error } = await supabase.from("wood_materials").select("*").eq("id", id).single()

    if (error) {
      throw error
    }

    return data as WoodMaterial
  } catch (error) {
    console.error(`Error fetching wood material with ID ${id}:`, error)
    return null
  }
}

export async function updateWoodMaterial(
  id: string,
  updates: Partial<WoodMaterialInput>,
): Promise<WoodMaterial | null> {
  try {
    // Verify the user has admin rights
    const isAdmin = await hasRole("admin")
    if (!isAdmin) {
      throw new Error("Only administrators can update wood materials")
    }

    const supabase = getSupabaseClient()

    const { data, error } = await supabase
      .from("wood_materials")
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

    return data as WoodMaterial
  } catch (error) {
    console.error(`Error updating wood material with ID ${id}:`, error)
    return null
  }
}

export async function toggleWoodMaterialStatus(id: string, active: boolean): Promise<boolean> {
  try {
    // Verify the user has admin rights
    const isAdmin = await hasRole("admin")
    if (!isAdmin) {
      throw new Error("Only administrators can update wood material status")
    }

    const supabase = getSupabaseClient()

    const { error } = await supabase
      .from("wood_materials")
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
    console.error(`Error toggling wood material status for ID ${id}:`, error)
    return false
  }
}

export async function deleteWoodMaterial(id: string): Promise<boolean> {
  try {
    // Verify the user has admin rights
    const isAdmin = await hasRole("admin")
    if (!isAdmin) {
      throw new Error("Only administrators can delete wood materials")
    }

    const supabase = getSupabaseClient()

    const { error } = await supabase.from("wood_materials").delete().eq("id", id)

    if (error) {
      throw error
    }

    return true
  } catch (error) {
    console.error(`Error deleting wood material with ID ${id}:`, error)
    return false
  }
}

export async function uploadWoodMaterialImage(file: File, materialId: string): Promise<string | null> {
  try {
    // Verify the user has admin rights
    const isAdmin = await hasRole("admin")
    if (!isAdmin) {
      throw new Error("Only administrators can upload wood material images")
    }

    const supabase = getSupabaseClient()

    // Generate a unique file path
    const filePath = `wood-materials/${materialId}/${Date.now()}-${file.name}`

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
    console.error("Error uploading wood material image:", error)
    return null
  }
}
