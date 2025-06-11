import { getSupabaseClient } from "./supabase-client"

// Types based on your actual patterns table structure
export interface Dimension {
  width: number
  height: number
  thickness: number
}

export interface WoodMaterialImage {
  url: string
  alt: string
}

export interface WoodMaterial {
  id: string
  name: string
  description?: string
  category: string
  finish_type: string
  color_hex?: string
  thumbnail_url?: string
  texture_url?: string
  price_factor: number
  length?: number
  width?: number
  thickness?: number
  texture_repeat_x?: number
  texture_repeat_y?: number
  is_premium: boolean
  base_price: number
  price_per_sqm: number
  images: WoodMaterialImage[]
  available_dimensions: Dimension[]
  wait_time_days: number
  active: boolean
  created_at?: string
  updated_at?: string
  created_by?: string
  // Additional fields for compatibility
  material_type: string
}

export interface WoodMaterialInput {
  name: string
  description?: string
  category: string
  finish_type?: string
  color_hex?: string
  thumbnail_url?: string
  texture_url?: string
  price_factor?: number
  length?: number
  width?: number
  thickness?: number
  texture_repeat_x?: number
  texture_repeat_y?: number
  is_premium?: boolean
  base_price: number
  price_per_sqm: number
  images?: WoodMaterialImage[]
  available_dimensions?: Dimension[]
  wait_time_days?: number
  active?: boolean
  material_type?: string // For backward compatibility
}

// Helper function to check if user has a specific role
async function userHasRole(roleName: string): Promise<boolean> {
  try {
    const supabase = getSupabaseClient()

    const { data: user } = await supabase.auth.getUser()
    if (!user.user) return false

    const { data, error } = await supabase.rpc("user_has_role", {
      user_uuid: user.user.id,
      role_name: roleName,
    })

    if (error) {
      console.error("Error checking user role:", error)
      return false
    }

    return data === true
  } catch (error) {
    console.error("Exception checking user role:", error)
    return false
  }
}

// Get all wood materials from patterns table
export async function getAllWoodMaterials(includeInactive = false): Promise<WoodMaterial[]> {
  try {
    console.log("🔍 Fetching wood materials from patterns table...")

    const supabase = getSupabaseClient()

    let query = supabase.from("patterns").select("*").order("name", { ascending: true })

    if (!includeInactive) {
      query = query.eq("active", true)
    }

    const { data, error } = await query

    if (error) {
      console.error("❌ Error fetching patterns:", error)
      throw new Error(`Failed to fetch materials: ${error.message}`)
    }

    if (!data) {
      console.log("⚠️ No data returned from patterns table")
      return []
    }

    console.log(`✅ Found ${data.length} patterns in database`)

    // Transform patterns data to WoodMaterial format
    const materials: WoodMaterial[] = data.map((pattern: any) => ({
      id: pattern.id,
      name: pattern.name,
      description: pattern.description || "",
      category: pattern.category || "wood",
      finish_type: pattern.finish_type || "natural",
      color_hex: pattern.color_hex,
      thumbnail_url: pattern.thumbnail_url,
      texture_url: pattern.texture_url,
      price_factor: pattern.price_factor || 1.0,
      length: pattern.length,
      width: pattern.width,
      thickness: pattern.thickness,
      texture_repeat_x: pattern.texture_repeat_x,
      texture_repeat_y: pattern.texture_repeat_y,
      is_premium: pattern.is_premium || false,
      base_price: pattern.base_price || 0,
      price_per_sqm: pattern.price_per_sqm || 0,
      images: pattern.images || [],
      available_dimensions: pattern.available_dimensions || [{ width: 2440, height: 1220, thickness: 18 }],
      wait_time_days: pattern.wait_time_days || 5,
      active: pattern.active !== false,
      created_at: pattern.created_at,
      updated_at: pattern.updated_at,
      created_by: pattern.created_by,
      material_type: pattern.category || "wood", // For compatibility
    }))

    console.log(`✅ Transformed ${materials.length} materials`)
    return materials
  } catch (error) {
    console.error("❌ Error in getAllWoodMaterials:", error)
    throw error
  }
}

// Get a specific wood material by ID
export async function getWoodMaterialById(id: string): Promise<WoodMaterial | null> {
  try {
    console.log(`🔍 Fetching material with ID: ${id}`)

    const supabase = getSupabaseClient()

    const { data, error } = await supabase.from("patterns").select("*").eq("id", id).single()

    if (error) {
      console.error("❌ Error fetching material:", error)
      if (error.code === "PGRST116") {
        return null // Not found
      }
      throw new Error(`Failed to fetch material: ${error.message}`)
    }

    if (!data) {
      return null
    }

    // Transform to WoodMaterial format
    const material: WoodMaterial = {
      id: data.id,
      name: data.name,
      description: data.description || "",
      category: data.category || "wood",
      finish_type: data.finish_type || "natural",
      color_hex: data.color_hex,
      thumbnail_url: data.thumbnail_url,
      texture_url: data.texture_url,
      price_factor: data.price_factor || 1.0,
      length: data.length,
      width: data.width,
      thickness: data.thickness,
      texture_repeat_x: data.texture_repeat_x,
      texture_repeat_y: data.texture_repeat_y,
      is_premium: data.is_premium || false,
      base_price: data.base_price || 0,
      price_per_sqm: data.price_per_sqm || 0,
      images: data.images || [],
      available_dimensions: data.available_dimensions || [{ width: 2440, height: 1220, thickness: 18 }],
      wait_time_days: data.wait_time_days || 5,
      active: data.active !== false,
      created_at: data.created_at,
      updated_at: data.updated_at,
      created_by: data.created_by,
      material_type: data.category || "wood",
    }

    console.log(`✅ Found material: ${material.name}`)
    return material
  } catch (error) {
    console.error("❌ Error in getWoodMaterialById:", error)
    throw error
  }
}

// Create a new wood material
export async function createWoodMaterial(materialData: WoodMaterialInput): Promise<WoodMaterial> {
  try {
    console.log("➕ Creating new material:", materialData.name)

    const supabase = getSupabaseClient()

    // Get current user
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser()

    if (userError) {
      console.error("❌ Error getting user:", userError)
      throw new Error(`Authentication required: ${userError.message}`)
    }

    if (!user) {
      throw new Error("User must be authenticated to create materials")
    }

    // Check if user has admin role
    const isAdmin = await userHasRole("admin")
    if (!isAdmin) {
      throw new Error("Admin privileges required to create materials")
    }

    // Check for duplicate names
    const { data: existingMaterial, error: checkError } = await supabase
      .from("patterns")
      .select("id")
      .eq("name", materialData.name)
      .maybeSingle()

    if (checkError) {
      console.error("❌ Error checking for existing material:", checkError)
      throw new Error(`Database error: ${checkError.message}`)
    }

    if (existingMaterial) {
      throw new Error(`A material with the name "${materialData.name}" already exists`)
    }

    // Prepare data for patterns table with all the correct columns
    const patternData = {
      name: materialData.name,
      description: materialData.description || "",
      category: materialData.category || materialData.material_type || "wood",
      finish_type: materialData.finish_type || "natural",
      color_hex: materialData.color_hex,
      thumbnail_url: materialData.thumbnail_url,
      texture_url: materialData.texture_url,
      price_factor: materialData.price_factor || 1.0,
      length: materialData.length,
      width: materialData.width,
      thickness: materialData.thickness,
      texture_repeat_x: materialData.texture_repeat_x,
      texture_repeat_y: materialData.texture_repeat_y,
      is_premium: materialData.is_premium || false,
      base_price: materialData.base_price,
      price_per_sqm: materialData.price_per_sqm,
      images: materialData.images || [],
      available_dimensions: materialData.available_dimensions || [{ width: 2440, height: 1220, thickness: 18 }],
      wait_time_days: materialData.wait_time_days || 5,
      active: materialData.active !== false,
      created_by: user.id, // Set the correct column name
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }

    const { data, error } = await supabase.from("patterns").insert([patternData]).select("*").single()

    if (error) {
      console.error("❌ Error creating material:", error)

      // Provide more specific error messages
      if (error.code === "23505") {
        throw new Error(`A material with the name "${materialData.name}" already exists`)
      } else if (error.code === "42501") {
        throw new Error("Insufficient permissions to create materials. Admin access required.")
      } else {
        throw new Error(`Failed to create material: ${error.message}`)
      }
    }

    if (!data) {
      throw new Error("No data returned after creating material")
    }

    console.log("✅ Material created successfully with ID:", data.id)

    // Transform response to WoodMaterial format
    const material: WoodMaterial = {
      id: data.id,
      name: data.name,
      description: data.description || "",
      category: data.category || "wood",
      finish_type: data.finish_type || "natural",
      color_hex: data.color_hex,
      thumbnail_url: data.thumbnail_url,
      texture_url: data.texture_url,
      price_factor: data.price_factor || 1.0,
      length: data.length,
      width: data.width,
      thickness: data.thickness,
      texture_repeat_x: data.texture_repeat_x,
      texture_repeat_y: data.texture_repeat_y,
      is_premium: data.is_premium || false,
      base_price: data.base_price,
      price_per_sqm: data.price_per_sqm,
      images: data.images || [],
      available_dimensions: data.available_dimensions || [],
      wait_time_days: data.wait_time_days,
      active: data.active,
      created_at: data.created_at,
      updated_at: data.updated_at,
      created_by: data.created_by,
      material_type: data.category || "wood",
    }

    return material
  } catch (error) {
    console.error("❌ Error in createWoodMaterial:", error)
    throw error
  }
}

// Update an existing wood material
export async function updateWoodMaterial(id: string, updates: Partial<WoodMaterialInput>): Promise<WoodMaterial> {
  try {
    console.log(`📝 Updating material ${id}`)

    const supabase = getSupabaseClient()

    // Check if user has admin or operator role
    const isAdmin = await userHasRole("admin")
    const isOperator = await userHasRole("operator")

    if (!isAdmin && !isOperator) {
      throw new Error("Admin or operator privileges required to update materials")
    }

    // Prepare updates for patterns table
    const patternUpdates: any = {
      updated_at: new Date().toISOString(),
    }

    if (updates.name !== undefined) patternUpdates.name = updates.name
    if (updates.description !== undefined) patternUpdates.description = updates.description
    if (updates.category !== undefined) patternUpdates.category = updates.category
    if (updates.material_type !== undefined) patternUpdates.category = updates.material_type
    if (updates.finish_type !== undefined) patternUpdates.finish_type = updates.finish_type
    if (updates.color_hex !== undefined) patternUpdates.color_hex = updates.color_hex
    if (updates.thumbnail_url !== undefined) patternUpdates.thumbnail_url = updates.thumbnail_url
    if (updates.texture_url !== undefined) patternUpdates.texture_url = updates.texture_url
    if (updates.price_factor !== undefined) patternUpdates.price_factor = updates.price_factor
    if (updates.length !== undefined) patternUpdates.length = updates.length
    if (updates.width !== undefined) patternUpdates.width = updates.width
    if (updates.thickness !== undefined) patternUpdates.thickness = updates.thickness
    if (updates.texture_repeat_x !== undefined) patternUpdates.texture_repeat_x = updates.texture_repeat_x
    if (updates.texture_repeat_y !== undefined) patternUpdates.texture_repeat_y = updates.texture_repeat_y
    if (updates.is_premium !== undefined) patternUpdates.is_premium = updates.is_premium
    if (updates.base_price !== undefined) patternUpdates.base_price = updates.base_price
    if (updates.price_per_sqm !== undefined) patternUpdates.price_per_sqm = updates.price_per_sqm
    if (updates.images !== undefined) patternUpdates.images = updates.images
    if (updates.available_dimensions !== undefined) patternUpdates.available_dimensions = updates.available_dimensions
    if (updates.wait_time_days !== undefined) patternUpdates.wait_time_days = updates.wait_time_days
    if (updates.active !== undefined) patternUpdates.active = updates.active

    const { data, error } = await supabase.from("patterns").update(patternUpdates).eq("id", id).select().single()

    if (error) {
      console.error("❌ Error updating material:", error)
      throw new Error(`Failed to update material: ${error.message}`)
    }

    console.log("✅ Material updated successfully")

    // Transform response to WoodMaterial format
    const material: WoodMaterial = {
      id: data.id,
      name: data.name,
      description: data.description || "",
      category: data.category || "wood",
      finish_type: data.finish_type || "natural",
      color_hex: data.color_hex,
      thumbnail_url: data.thumbnail_url,
      texture_url: data.texture_url,
      price_factor: data.price_factor || 1.0,
      length: data.length,
      width: data.width,
      thickness: data.thickness,
      texture_repeat_x: data.texture_repeat_x,
      texture_repeat_y: data.texture_repeat_y,
      is_premium: data.is_premium || false,
      base_price: data.base_price,
      price_per_sqm: data.price_per_sqm,
      images: data.images || [],
      available_dimensions: data.available_dimensions || [],
      wait_time_days: data.wait_time_days,
      active: data.active,
      created_at: data.created_at,
      updated_at: data.updated_at,
      created_by: data.created_by,
      material_type: data.category || "wood",
    }

    return material
  } catch (error) {
    console.error("❌ Error in updateWoodMaterial:", error)
    throw error
  }
}

// Toggle material active status
export async function toggleWoodMaterialStatus(id: string, active: boolean): Promise<void> {
  try {
    console.log(`🔄 Toggling material ${id} status to ${active}`)

    const supabase = getSupabaseClient()

    // Check if user has admin or operator role
    const isAdmin = await userHasRole("admin")
    const isOperator = await userHasRole("operator")

    if (!isAdmin && !isOperator) {
      throw new Error("Admin or operator privileges required to toggle material status")
    }

    const { error } = await supabase
      .from("patterns")
      .update({
        active,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)

    if (error) {
      console.error("❌ Error toggling material status:", error)
      throw new Error(`Failed to toggle material status: ${error.message}`)
    }

    console.log("✅ Material status updated successfully")
  } catch (error) {
    console.error("❌ Error in toggleWoodMaterialStatus:", error)
    throw error
  }
}

// Delete a wood material
export async function deleteWoodMaterial(id: string): Promise<void> {
  try {
    console.log(`🗑️ Deleting material ${id}`)

    const supabase = getSupabaseClient()

    // Check if user has admin role
    const isAdmin = await userHasRole("admin")
    if (!isAdmin) {
      throw new Error("Admin privileges required to delete materials")
    }

    const { error } = await supabase.from("patterns").delete().eq("id", id)

    if (error) {
      console.error("❌ Error deleting material:", error)
      throw new Error(`Failed to delete material: ${error.message}`)
    }

    console.log("✅ Material deleted successfully")
  } catch (error) {
    console.error("❌ Error in deleteWoodMaterial:", error)
    throw error
  }
}

// Upload image for wood material
export async function uploadWoodMaterialImage(file: File, materialId: string): Promise<string> {
  try {
    console.log(`📸 Uploading image for material ${materialId}`)

    const supabase = getSupabaseClient()

    // Generate unique filename
    const fileExt = file.name.split(".").pop()
    const fileName = `${materialId}-${Date.now()}.${fileExt}`
    const filePath = `materials/${fileName}`

    // Upload to Supabase Storage
    const { data: uploadData, error: uploadError } = await supabase.storage
      .from("material-images")
      .upload(filePath, file)

    if (uploadError) {
      console.error("❌ Error uploading image:", uploadError)
      throw new Error(`Failed to upload image: ${uploadError.message}`)
    }

    // Get public URL
    const { data: urlData } = supabase.storage.from("material-images").getPublicUrl(filePath)

    console.log("✅ Image uploaded successfully")
    return urlData.publicUrl
  } catch (error) {
    console.error("❌ Error in uploadWoodMaterialImage:", error)
    throw error
  }
}
