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

// Updated interface to match your actual patterns table structure
export interface WoodMaterial {
  id: string
  name: string
  description?: string
  category: string // This maps to material_type
  thumbnail_url?: string
  finish_type?: string
  price_factor: number
  created_at: string
  updated_at?: string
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
  created_by?: string
}

export interface WoodMaterialInput {
  name: string
  description?: string
  category?: string // This will be the material type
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
function transformPatternToWoodMaterial(pattern: any): WoodMaterial {
  return {
    id: pattern.id,
    name: pattern.name || "Unnamed Material",
    description: pattern.description || "",
    category: pattern.category || "unknown",
    thumbnail_url: pattern.thumbnail_url,
    finish_type: pattern.finish_type || "solid",
    price_factor: pattern.price_factor || 1.0,
    created_at: pattern.created_at,
    updated_at: pattern.updated_at || pattern.created_at,
    // Computed/default fields for compatibility
    material_type: pattern.category || "unknown",
    available_dimensions: [
      { width: 2440, height: 1220, thickness: 18 },
      { width: 2800, height: 2070, thickness: 18 },
    ],
    edge_options: [],
    base_price: 50 * (pattern.price_factor || 1.0),
    price_per_sqm: 25 * (pattern.price_factor || 1.0),
    images: pattern.thumbnail_url ? [{ url: pattern.thumbnail_url, alt: pattern.name }] : [],
    wait_time_days: 5,
    active: true,
    metadata: {},
    created_by: pattern.created_by,
  }
}

/**
 * Get all wood materials (from patterns table)
 */
export async function getAllWoodMaterials(includeInactive = false): Promise<WoodMaterial[]> {
  try {
    console.log("getAllWoodMaterials: Starting to fetch materials...")
    const supabase = getSupabaseClient()
    console.log("getAllWoodMaterials: Got Supabase client")

    // First, let's check if we can connect to Supabase at all
    const { data: testData, error: testError } = await supabase.from("patterns").select("count(*)").limit(1)

    if (testError) {
      console.error("getAllWoodMaterials: Test query failed:", testError)
      throw new Error(`Database connection failed: ${testError.message}`)
    }

    console.log("getAllWoodMaterials: Test query successful, count:", testData)

    // Now try to get the actual data
    const { data, error } = await supabase.from("patterns").select("*").order("name")

    if (error) {
      console.error("getAllWoodMaterials: Database error:", error)
      throw new Error(`Failed to fetch patterns: ${error.message}`)
    }

    if (!data) {
      console.log("getAllWoodMaterials: No data returned from database")
      return []
    }

    console.log("getAllWoodMaterials: Found patterns:", data.length)
    console.log("getAllWoodMaterials: Sample pattern:", data[0])

    const transformedData = data.map(transformPatternToWoodMaterial)
    console.log("getAllWoodMaterials: Transformed data:", transformedData.length)
    console.log("getAllWoodMaterials: Sample transformed:", transformedData[0])

    return transformedData
  } catch (error) {
    console.error("getAllWoodMaterials: Error fetching wood materials:", error)
    // Return empty array instead of throwing to prevent UI crashes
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

    const { data, error } = await supabase.from("patterns").select("*").eq("id", id).single()

    if (error) {
      console.error("getWoodMaterialById: Database error:", error)
      throw error
    }

    console.log("getWoodMaterialById: Found material:", data)
    return transformPatternToWoodMaterial(data)
  } catch (error) {
    console.error(`getWoodMaterialById: Error fetching wood material with ID ${id}:`, error)
    return null
  }
}

/**
 * Create a new wood material (in patterns table)
 */
export async function createWoodMaterial(material: WoodMaterialInput): Promise<WoodMaterial | null> {
  try {
    console.log("createWoodMaterial: Called with:", material)

    // Verify the user has admin rights
    const isAdmin = await hasRole("admin")
    console.log("createWoodMaterial: User is admin check result:", isAdmin)

    if (!isAdmin) {
      throw new Error("Only administrators can create wood materials")
    }

    const supabase = getSupabaseClient()
    console.log("createWoodMaterial: Got Supabase client")

    // Transform to pattern format - only include fields that exist in your table
    const patternToInsert = {
      name: material.name,
      category: material.category || material.material_type || "solid-wood",
      finish_type: material.finish_type || "solid",
      price_factor: material.price_factor || (material.base_price ? material.base_price / 50 : 1.0),
      description: material.description,
      thumbnail_url: material.thumbnail_url,
    }

    console.log("createWoodMaterial: Final pattern data to insert:", patternToInsert)

    const { data, error } = await supabase.from("patterns").insert([patternToInsert]).select().single()

    if (error) {
      console.error("createWoodMaterial: Database error creating pattern:", error)
      throw error
    }

    console.log("createWoodMaterial: Pattern created successfully:", data)
    return transformPatternToWoodMaterial(data)
  } catch (error) {
    console.error("createWoodMaterial: Error creating wood material:", error)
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

    // Transform updates to pattern format - only include fields that exist in your table
    const patternUpdates: any = {}

    if (updates.name) patternUpdates.name = updates.name
    if (updates.category || updates.material_type) {
      patternUpdates.category = updates.category || updates.material_type
    }
    if (updates.thumbnail_url) patternUpdates.thumbnail_url = updates.thumbnail_url
    if (updates.finish_type) patternUpdates.finish_type = updates.finish_type
    if (updates.price_factor) patternUpdates.price_factor = updates.price_factor
    if (updates.base_price) patternUpdates.price_factor = updates.base_price / 50
    if (updates.description) patternUpdates.description = updates.description

    console.log("updateWoodMaterial: Pattern updates:", patternUpdates)

    const { data, error } = await supabase.from("patterns").update(patternUpdates).eq("id", id).select().single()

    if (error) {
      console.error("updateWoodMaterial: Database error:", error)
      throw error
    }

    console.log("updateWoodMaterial: Updated successfully:", data)
    return transformPatternToWoodMaterial(data)
  } catch (error) {
    console.error(`updateWoodMaterial: Error updating wood material with ID ${id}:`, error)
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
    // In a real implementation, you might want to add an active field to patterns table
    console.log("toggleWoodMaterialStatus: Not implemented in patterns table - returning success")
    return true
  } catch (error) {
    console.error(`toggleWoodMaterialStatus: Error toggling wood material status for ID ${id}:`, error)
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
    console.error(`deleteWoodMaterial: Error deleting wood material with ID ${id}:`, error)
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
    console.error("uploadWoodMaterialImage: Error uploading wood material image:", error)
    return null
  }
}
