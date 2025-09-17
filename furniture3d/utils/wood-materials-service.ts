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

// Updated interface to match your patterns table
export interface WoodMaterial {
  id: string
  name: string
  description?: string
  category: string // This maps to material_type
  color?: string
  thumbnail_url?: string
  finish_type?: string
  price_factor: number
  created_at: string
  updated_at: string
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
  category: string // This will be the material type
  color?: string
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
  thumbnail_url?: string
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
    name: pattern.name,
    description: pattern.description || "",
    category: pattern.category,
    color: pattern.color || "#FFFFFF",
    thumbnail_url: pattern.thumbnail_url,
    finish_type: pattern.finish_type || "solid",
    price_factor: pattern.price_factor || 1.0,
    created_at: pattern.created_at,
    updated_at: pattern.updated_at,
    // Computed/default fields for compatibility
    material_type: pattern.category,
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
    const supabase = getSupabaseClient()

    const query = supabase.from("patterns").select("*").order("name")

    const { data, error } = await query

    if (error) {
      console.error("Database error:", error)
      throw error
    }

    if (!data) {
      console.log("No patterns found in database")
      return []
    }

    console.log("Found patterns:", data.length)
    return data.map(transformPatternToWoodMaterial)
  } catch (error) {
    console.error("Error fetching wood materials:", error)
    return []
  }
}

/**
 * Get a wood material by ID (from patterns table)
 */
export async function getWoodMaterialById(id: string): Promise<WoodMaterial | null> {
  try {
    const supabase = getSupabaseClient()

    const { data, error } = await supabase.from("patterns").select("*").eq("id", id).single()

    if (error) {
      throw error
    }

    return transformPatternToWoodMaterial(data)
  } catch (error) {
    console.error(`Error fetching wood material with ID ${id}:`, error)
    return null
  }
}

/**
 * Create a new wood material (in patterns table)
 */
export async function createWoodMaterial(material: WoodMaterialInput): Promise<WoodMaterial | null> {
  try {
    console.log("createWoodMaterial called with:", material)

    // Verify the user has admin rights
    const isAdmin = await hasRole("admin")
    console.log("User is admin check result:", isAdmin)

    if (!isAdmin) {
      throw new Error("Only administrators can create wood materials")
    }

    const supabase = getSupabaseClient()
    console.log("Got Supabase client")

    // Transform to pattern format
    const patternToInsert = {
      name: material.name,
      category: material.category || material.material_type || "solid-wood",
      color: material.color || "#FFFFFF",
      thumbnail_url: material.thumbnail_url,
      finish_type: material.finish_type || "solid",
      price_factor: material.price_factor || (material.base_price ? material.base_price / 50 : 1.0),
      description: material.description,
    }

    console.log("Final pattern data to insert:", patternToInsert)

    const { data, error } = await supabase.from("patterns").insert([patternToInsert]).select().single()

    if (error) {
      console.error("Database error creating pattern:", error)
      throw error
    }

    console.log("Pattern created successfully:", data)
    return transformPatternToWoodMaterial(data)
  } catch (error) {
    console.error("Error creating wood material:", error)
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
    if (updates.color) patternUpdates.color = updates.color
    if (updates.thumbnail_url) patternUpdates.thumbnail_url = updates.thumbnail_url
    if (updates.finish_type) patternUpdates.finish_type = updates.finish_type
    if (updates.price_factor) patternUpdates.price_factor = updates.price_factor
    if (updates.base_price) patternUpdates.price_factor = updates.base_price / 50
    if (updates.description) patternUpdates.description = updates.description

    const { data, error } = await supabase.from("patterns").update(patternUpdates).eq("id", id).select().single()

    if (error) {
      throw error
    }

    return transformPatternToWoodMaterial(data)
  } catch (error) {
    console.error(`Error updating wood material with ID ${id}:`, error)
    return null
  }
}

/**
 * Toggle the active status of a wood material
 * Note: patterns table doesn't have active field, so this is a no-op for now
 */
export async function toggleWoodMaterialStatus(id: string, active: boolean): Promise<boolean> {
  try {
    // Since patterns table doesn't have active field, we'll just return success
    // In a real implementation, you might want to add an active field to patterns table
    console.log(`Toggle status for pattern ${id} to ${active} - not implemented in patterns table`)
    return true
  } catch (error) {
    console.error(`Error toggling wood material status for ID ${id}:`, error)
    return false
  }
}

/**
 * Delete a wood material (from patterns table)
 */
export async function deleteWoodMaterial(id: string): Promise<boolean> {
  try {
    // Verify the user has admin rights
    const isAdmin = await hasRole("admin")
    if (!isAdmin) {
      throw new Error("Only administrators can delete wood materials")
    }

    const supabase = getSupabaseClient()

    const { error } = await supabase.from("patterns").delete().eq("id", id)

    if (error) {
      throw error
    }

    return true
  } catch (error) {
    console.error(`Error deleting wood material with ID ${id}:`, error)
    return false
  }
}

/**
 * Upload an image for a wood material
 */
export async function uploadWoodMaterialImage(file: File, materialId: string): Promise<string | null> {
  try {
    // Verify the user has admin rights
    const isAdmin = await hasRole("admin")
    if (!isAdmin) {
      throw new Error("Only administrators can upload wood material images")
    }

    const supabase = getSupabaseClient()

    // Generate a unique file path
    const filePath = `patterns/${materialId}/${Date.now()}-${file.name}`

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
