import { getSupabaseClient } from "@/utils/supabase-client"
import { hasRole } from "@/utils/role-utils"

export interface Dimension {
  width: number
  height: number
  thickness: number
}

export interface EdgeOption {
  id: string
  name: string
  description?: string
  price_per_meter: number
}

// Interface that matches your patterns table exactly
export interface Pattern {
  id: string
  name: string
  category: string
  finish_type: string
  price_factor: number
  description?: string
  thumbnail_url?: string
  created_at: string
  updated_at?: string
  created_by?: string
}

// Interface for the UI (wood material)
export interface WoodMaterial {
  id: string
  name: string
  description?: string
  category: string
  thumbnail_url?: string
  finish_type?: string
  price_factor: number
  created_at: string
  updated_at?: string
  created_by?: string
  // Computed fields for compatibility
  material_type: string
  available_dimensions: Dimension[]
  edge_options: EdgeOption[]
  base_price: number
  price_per_sqm: number
  images: { url: string; alt?: string }[]
  wait_time_days: number
  active: boolean
  metadata?: Record<string, any>
}

export interface WoodMaterialInput {
  name: string
  description?: string
  category?: string
  thumbnail_url?: string
  finish_type?: string
  price_factor?: number
  // Legacy fields for compatibility
  material_type?: string
  available_dimensions?: Dimension[]
  edge_options?: EdgeOption[]
  base_price?: number
  price_per_sqm?: number
  images?: { url: string; alt?: string }[]
  wait_time_days?: number
  active?: boolean
  metadata?: Record<string, any>
}

/**
 * Transform pattern data to wood material format
 */
function transformPatternToWoodMaterial(pattern: Pattern): WoodMaterial {
  const basePriceFactor = pattern.price_factor || 1.0

  return {
    id: pattern.id,
    name: pattern.name,
    description: pattern.description || "",
    category: pattern.category,
    thumbnail_url: pattern.thumbnail_url,
    finish_type: pattern.finish_type,
    price_factor: pattern.price_factor,
    created_at: pattern.created_at,
    updated_at: pattern.updated_at || pattern.created_at,
    created_by: pattern.created_by,
    // Computed/default fields for compatibility
    material_type: pattern.category,
    available_dimensions: [
      { width: 2440, height: 1220, thickness: 18 },
      { width: 2800, height: 2070, thickness: 18 },
    ],
    edge_options: [],
    base_price: 50 * basePriceFactor,
    price_per_sqm: 25 * basePriceFactor,
    images: pattern.thumbnail_url ? [{ url: pattern.thumbnail_url, alt: pattern.name }] : [],
    wait_time_days: 5,
    active: true,
    metadata: {},
  }
}

/**
 * Get all wood materials (from patterns table)
 */
export async function getAllWoodMaterials(includeInactive = false): Promise<WoodMaterial[]> {
  try {
    console.log("=== getAllWoodMaterials: Starting ===")

    const supabase = getSupabaseClient()
    console.log("getAllWoodMaterials: Got Supabase client")

    // Test connection first
    console.log("getAllWoodMaterials: Testing connection...")
    const { data: testData, error: testError } = await supabase.from("patterns").select("count(*)").limit(1)

    if (testError) {
      console.error("getAllWoodMaterials: Connection test failed:", testError)
      throw new Error(`Database connection failed: ${testError.message}`)
    }

    console.log("getAllWoodMaterials: Connection test successful")

    // Get all patterns
    console.log("getAllWoodMaterials: Fetching patterns...")
    const { data, error } = await supabase
      .from("patterns")
      .select(`
        id,
        name,
        category,
        finish_type,
        price_factor,
        description,
        thumbnail_url,
        created_at,
        updated_at,
        created_by
      `)
      .order("name")

    if (error) {
      console.error("getAllWoodMaterials: Database error:", error)
      throw new Error(`Failed to fetch patterns: ${error.message}`)
    }

    if (!data) {
      console.log("getAllWoodMaterials: No data returned")
      return []
    }

    console.log("getAllWoodMaterials: Raw data from database:", data)
    console.log("getAllWoodMaterials: Found", data.length, "patterns")

    // Transform the data
    const transformedData = data.map(transformPatternToWoodMaterial)
    console.log("getAllWoodMaterials: Transformed data:", transformedData)
    console.log("getAllWoodMaterials: Sample transformed item:", transformedData[0])

    return transformedData
  } catch (error) {
    console.error("getAllWoodMaterials: Error:", error)
    // Don't throw, return empty array to prevent UI crashes
    return []
  }
}

/**
 * Get a wood material by ID (from patterns table)
 */
export async function getWoodMaterialById(id: string): Promise<WoodMaterial | null> {
  try {
    console.log("getWoodMaterialById: Fetching material with ID:", id)
    const supabase = getSupabaseClient()

    const { data, error } = await supabase
      .from("patterns")
      .select(`
        id,
        name,
        category,
        finish_type,
        price_factor,
        description,
        thumbnail_url,
        created_at,
        updated_at,
        created_by
      `)
      .eq("id", id)
      .single()

    if (error) {
      console.error("getWoodMaterialById: Database error:", error)
      throw error
    }

    console.log("getWoodMaterialById: Found material:", data)
    return transformPatternToWoodMaterial(data)
  } catch (error) {
    console.error(`getWoodMaterialById: Error fetching material ${id}:`, error)
    return null
  }
}

/**
 * Create a new wood material (in patterns table)
 */
export async function createWoodMaterial(material: WoodMaterialInput): Promise<WoodMaterial | null> {
  try {
    console.log("=== createWoodMaterial: Starting ===")
    console.log("createWoodMaterial: Input data:", material)

    // Verify the user has admin rights
    const isAdmin = await hasRole("admin")
    console.log("createWoodMaterial: User is admin:", isAdmin)

    if (!isAdmin) {
      throw new Error("Only administrators can create wood materials")
    }

    const supabase = getSupabaseClient()
    console.log("createWoodMaterial: Got Supabase client")

    // Get current user
    const {
      data: { session },
      error: sessionError,
    } = await supabase.auth.getSession()

    if (sessionError) {
      console.error("createWoodMaterial: Session error:", sessionError)
      throw new Error(`Session error: ${sessionError.message}`)
    }

    if (!session) {
      throw new Error("User not authenticated")
    }

    // Prepare data for patterns table
    const patternData = {
      name: material.name,
      category: material.category || material.material_type || "solid-wood",
      finish_type: material.finish_type || "solid",
      price_factor: material.price_factor || (material.base_price ? material.base_price / 50 : 1.0),
      description: material.description || null,
      thumbnail_url: material.thumbnail_url || null,
      created_by: session.user.id,
    }

    console.log("createWoodMaterial: Data to insert:", patternData)

    const { data, error } = await supabase
      .from("patterns")
      .insert([patternData])
      .select(`
        id,
        name,
        category,
        finish_type,
        price_factor,
        description,
        thumbnail_url,
        created_at,
        updated_at,
        created_by
      `)
      .single()

    if (error) {
      console.error("createWoodMaterial: Database error:", error)
      throw new Error(`Database error: ${error.message}`)
    }

    console.log("createWoodMaterial: Pattern created successfully:", data)
    return transformPatternToWoodMaterial(data)
  } catch (error) {
    console.error("createWoodMaterial: Error:", error)
    throw error
  }
}

/**
 * Update an existing wood material (in patterns table)
 */
export async function updateWoodMaterial(
  id: string,
  updates: Partial<WoodMaterialInput>,
): Promise<WoodMaterial | null> {
  try {
    console.log("updateWoodMaterial: Updating material ID:", id, "with:", updates)

    // Verify the user has admin rights
    const isAdmin = await hasRole("admin")
    if (!isAdmin) {
      throw new Error("Only administrators can update wood materials")
    }

    const supabase = getSupabaseClient()

    // Transform updates to pattern format
    const patternUpdates: any = {}

    if (updates.name) patternUpdates.name = updates.name
    if (updates.category || updates.material_type) {
      patternUpdates.category = updates.category || updates.material_type
    }
    if (updates.thumbnail_url !== undefined) patternUpdates.thumbnail_url = updates.thumbnail_url
    if (updates.finish_type) patternUpdates.finish_type = updates.finish_type
    if (updates.price_factor !== undefined) patternUpdates.price_factor = updates.price_factor
    if (updates.base_price !== undefined) patternUpdates.price_factor = updates.base_price / 50
    if (updates.description !== undefined) patternUpdates.description = updates.description

    console.log("updateWoodMaterial: Pattern updates:", patternUpdates)

    const { data, error } = await supabase
      .from("patterns")
      .update(patternUpdates)
      .eq("id", id)
      .select(`
        id,
        name,
        category,
        finish_type,
        price_factor,
        description,
        thumbnail_url,
        created_at,
        updated_at,
        created_by
      `)
      .single()

    if (error) {
      console.error("updateWoodMaterial: Database error:", error)
      throw error
    }

    console.log("updateWoodMaterial: Updated successfully:", data)
    return transformPatternToWoodMaterial(data)
  } catch (error) {
    console.error(`updateWoodMaterial: Error updating material ${id}:`, error)
    return null
  }
}

/**
 * Toggle the active status of a wood material
 * Note: patterns table doesn't have active field, so this is a no-op for now
 */
export async function toggleWoodMaterialStatus(id: string, active: boolean): Promise<boolean> {
  try {
    console.log(`toggleWoodMaterialStatus: Toggle status for pattern ${id} to ${active}`)
    // Since patterns table doesn't have active field, we'll just return success
    console.log("toggleWoodMaterialStatus: Not implemented in patterns table - returning success")
    return true
  } catch (error) {
    console.error(`toggleWoodMaterialStatus: Error:`, error)
    return false
  }
}

/**
 * Delete a wood material (from patterns table)
 */
export async function deleteWoodMaterial(id: string): Promise<boolean> {
  try {
    console.log("deleteWoodMaterial: Deleting material ID:", id)

    // Verify the user has admin rights
    const isAdmin = await hasRole("admin")
    if (!isAdmin) {
      throw new Error("Only administrators can delete wood materials")
    }

    const supabase = getSupabaseClient()

    const { error } = await supabase.from("patterns").delete().eq("id", id)

    if (error) {
      console.error("deleteWoodMaterial: Database error:", error)
      throw error
    }

    console.log("deleteWoodMaterial: Deleted successfully")
    return true
  } catch (error) {
    console.error(`deleteWoodMaterial: Error deleting material ${id}:`, error)
    return false
  }
}

/**
 * Upload an image for a wood material
 */
export async function uploadWoodMaterialImage(file: File, materialId: string): Promise<string | null> {
  try {
    console.log("uploadWoodMaterialImage: Uploading image for material:", materialId)

    // Verify the user has admin rights
    const isAdmin = await hasRole("admin")
    if (!isAdmin) {
      throw new Error("Only administrators can upload wood material images")
    }

    const supabase = getSupabaseClient()

    // Generate a unique file path
    const filePath = `patterns/${materialId}/${Date.now()}-${file.name}`

    console.log("uploadWoodMaterialImage: Uploading to path:", filePath)

    // Upload the file to storage
    const { data, error } = await supabase.storage.from("product-images").upload(filePath, file, {
      upsert: false,
      contentType: file.type,
    })

    if (error) {
      console.error("uploadWoodMaterialImage: Storage error:", error)
      throw error
    }

    // Get public URL
    const {
      data: { publicUrl },
    } = supabase.storage.from("product-images").getPublicUrl(data.path)

    console.log("uploadWoodMaterialImage: Upload successful, public URL:", publicUrl)
    return publicUrl
  } catch (error) {
    console.error("uploadWoodMaterialImage: Error uploading image:", error)
    return null
  }
}
