import { getSupabaseClient } from "./supabase-client"

// Types based on your wood_materials table structure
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
  material_type: string
  base_price: number
  price_per_sqm: number
  thumbnail_url?: string
  images: WoodMaterialImage[]
  available_dimensions: Dimension[]
  wait_time_days: number
  active: boolean
  created_at?: string
  updated_at?: string
  stock_quantity?: number
  min_stock_level?: number
}

export interface WoodMaterialInput {
  name: string
  description?: string
  material_type: string
  base_price: number
  price_per_sqm: number
  thumbnail_url?: string
  images: WoodMaterialImage[]
  available_dimensions: Dimension[]
  wait_time_days: number
  active: boolean
  stock_quantity?: number
  min_stock_level?: number
}

// Get all wood materials from wood_materials table
export async function getAllWoodMaterials(includeInactive = false): Promise<WoodMaterial[]> {
  try {
    console.log("🔍 Fetching wood materials from wood_materials table...")

    const supabase = getSupabaseClient()

    let query = supabase.from("wood_materials").select("*").order("name", { ascending: true })

    if (!includeInactive) {
      query = query.eq("active", true)
    }

    const { data, error } = await query

    if (error) {
      console.error("❌ Error fetching wood materials:", error)
      throw new Error(`Failed to fetch materials: ${error.message}`)
    }

    if (!data) {
      console.log("⚠️ No data returned from wood_materials table")
      return []
    }

    console.log(`✅ Found ${data.length} wood materials in database`)

    // Transform data to WoodMaterial format with safe defaults
    const materials: WoodMaterial[] = data.map((material: any) => ({
      id: material.id,
      name: material.name || "Unnamed Material",
      description: material.description || "",
      material_type: material.material_type || "hardwood",
      base_price: material.base_price || 0,
      price_per_sqm: material.price_per_sqm || 0,
      thumbnail_url: material.thumbnail_url || null,
      images: material.images || [],
      available_dimensions: material.available_dimensions || [{ width: 2440, height: 1220, thickness: 18 }],
      wait_time_days: material.wait_time_days || 5,
      active: material.active !== undefined ? material.active : true,
      created_at: material.created_at,
      updated_at: material.updated_at,
      stock_quantity: material.stock_quantity || 0,
      min_stock_level: material.min_stock_level || 10,
    }))

    console.log(`✅ Transformed ${materials.length} materials`)
    return materials
  } catch (error) {
    console.error("❌ Error in getAllWoodMaterials:", error)
    // Return empty array instead of throwing to prevent dashboard crash
    return []
  }
}

// Get a specific wood material by ID
export async function getWoodMaterialById(id: string): Promise<WoodMaterial | null> {
  try {
    console.log(`🔍 Fetching material with ID: ${id}`)

    const supabase = getSupabaseClient()

    const { data, error } = await supabase.from("wood_materials").select("*").eq("id", id).single()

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

    // Transform to WoodMaterial format with safe defaults
    const material: WoodMaterial = {
      id: data.id,
      name: data.name || "Unnamed Material",
      description: data.description || "",
      material_type: data.material_type || "hardwood",
      base_price: data.base_price || 0,
      price_per_sqm: data.price_per_sqm || 0,
      thumbnail_url: data.thumbnail_url || null,
      images: data.images || [],
      available_dimensions: data.available_dimensions || [{ width: 2440, height: 1220, thickness: 18 }],
      wait_time_days: data.wait_time_days || 5,
      active: data.active !== undefined ? data.active : true,
      created_at: data.created_at,
      updated_at: data.updated_at,
      stock_quantity: data.stock_quantity || 0,
      min_stock_level: data.min_stock_level || 10,
    }

    console.log(`✅ Found material: ${material.name}`)
    return material
  } catch (error) {
    console.error("❌ Error in getWoodMaterialById:", error)
    return null
  }
}

// Create a new wood material
export async function createWoodMaterial(materialData: WoodMaterialInput): Promise<WoodMaterial> {
  try {
    console.log("➕ Creating new material:", materialData.name)

    const supabase = getSupabaseClient()

    // Prepare data for wood_materials table
    const woodMaterialData = {
      name: materialData.name,
      description: materialData.description || "",
      material_type: materialData.material_type || "hardwood",
      base_price: materialData.base_price || 0,
      price_per_sqm: materialData.price_per_sqm || 0,
      thumbnail_url: materialData.thumbnail_url || null,
      images: materialData.images || [],
      available_dimensions: materialData.available_dimensions || [{ width: 2440, height: 1220, thickness: 18 }],
      wait_time_days: materialData.wait_time_days || 5,
      active: materialData.active !== undefined ? materialData.active : true,
      stock_quantity: materialData.stock_quantity || 0,
      min_stock_level: materialData.min_stock_level || 10,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }

    const { data, error } = await supabase.from("wood_materials").insert(woodMaterialData).select().single()

    if (error) {
      console.error("❌ Error creating material:", error)
      throw new Error(`Failed to create material: ${error.message}`)
    }

    console.log("✅ Material created successfully")

    // Transform response to WoodMaterial format
    const material: WoodMaterial = {
      id: data.id,
      name: data.name,
      description: data.description || "",
      material_type: data.material_type,
      base_price: data.base_price,
      price_per_sqm: data.price_per_sqm,
      thumbnail_url: data.thumbnail_url,
      images: data.images || [],
      available_dimensions: data.available_dimensions || [],
      wait_time_days: data.wait_time_days,
      active: data.active,
      created_at: data.created_at,
      updated_at: data.updated_at,
      stock_quantity: data.stock_quantity,
      min_stock_level: data.min_stock_level,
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

    // Prepare updates for wood_materials table
    const materialUpdates: any = {
      updated_at: new Date().toISOString(),
    }

    if (updates.name !== undefined) materialUpdates.name = updates.name
    if (updates.description !== undefined) materialUpdates.description = updates.description
    if (updates.material_type !== undefined) materialUpdates.material_type = updates.material_type
    if (updates.base_price !== undefined) materialUpdates.base_price = updates.base_price
    if (updates.price_per_sqm !== undefined) materialUpdates.price_per_sqm = updates.price_per_sqm
    if (updates.thumbnail_url !== undefined) materialUpdates.thumbnail_url = updates.thumbnail_url
    if (updates.images !== undefined) materialUpdates.images = updates.images
    if (updates.available_dimensions !== undefined) materialUpdates.available_dimensions = updates.available_dimensions
    if (updates.wait_time_days !== undefined) materialUpdates.wait_time_days = updates.wait_time_days
    if (updates.active !== undefined) materialUpdates.active = updates.active
    if (updates.stock_quantity !== undefined) materialUpdates.stock_quantity = updates.stock_quantity
    if (updates.min_stock_level !== undefined) materialUpdates.min_stock_level = updates.min_stock_level

    const { data, error } = await supabase.from("wood_materials").update(materialUpdates).eq("id", id).select().single()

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
      material_type: data.material_type,
      base_price: data.base_price,
      price_per_sqm: data.price_per_sqm,
      thumbnail_url: data.thumbnail_url,
      images: data.images || [],
      available_dimensions: data.available_dimensions || [],
      wait_time_days: data.wait_time_days,
      active: data.active,
      created_at: data.created_at,
      updated_at: data.updated_at,
      stock_quantity: data.stock_quantity,
      min_stock_level: data.min_stock_level,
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

    const { error } = await supabase
      .from("wood_materials")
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

    const { error } = await supabase.from("wood_materials").delete().eq("id", id)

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
