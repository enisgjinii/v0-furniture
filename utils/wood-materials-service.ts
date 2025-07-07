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

    // For development, allow access
    if (process.env.NODE_ENV === "development") {
      return true
    }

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

// Helper function to get available columns in patterns table
async function getAvailableColumns(): Promise<string[]> {
  try {
    const supabase = getSupabaseClient()

    // Try to get table schema information
    const { data, error } = await supabase.from("patterns").select("*").limit(1)

    if (error) {
      console.error("Error checking table schema:", error)
      return ["id", "name", "description", "created_at", "updated_at"] // Basic fallback
    }

    if (data && data.length > 0) {
      return Object.keys(data[0])
    }

    return ["id", "name", "description", "created_at", "updated_at"] // Basic fallback
  } catch (error) {
    console.error("Exception checking table schema:", error)
    return ["id", "name", "description", "created_at", "updated_at"] // Basic fallback
  }
}

// Helper function to safely get a value from an object with fallbacks
function safeGet(obj: any, ...keys: string[]): any {
  for (const key of keys) {
    if (obj && obj[key] !== undefined && obj[key] !== null) {
      return obj[key]
    }
  }
  return null
}

// Get all wood materials from patterns table
export async function getAllWoodMaterials(includeInactive = false): Promise<WoodMaterial[]> {
  try {
    console.log("🔍 Fetching wood materials from patterns table...")

    const supabase = getSupabaseClient()

    // First, try a simple query to see what works
    let { data, error } = await supabase.from("patterns").select("*").order("name", { ascending: true })

    if (error) {
      console.error("❌ Error fetching patterns:", error)
      throw new Error(`Failed to fetch materials: ${error.message}`)
    }

    if (!data) {
      console.log("⚠️ No data returned from patterns table")
      return []
    }

    console.log(`✅ Found ${data.length} patterns in database`)

    // Filter by active status if requested and column exists
    if (!includeInactive && data.length > 0) {
      const firstRecord = data[0]
      if ("active" in firstRecord) {
        data = data.filter((item) => item.active !== false)
      } else if ("is_active" in firstRecord) {
        data = data.filter((item) => item.is_active !== false)
      }
    }

    return transformPatternsToMaterials(data)
  } catch (error) {
    console.error("❌ Error in getAllWoodMaterials:", error)
    throw error
  }
}

// Helper function to transform patterns data to WoodMaterial format
function transformPatternsToMaterials(data: any[]): WoodMaterial[] {
  return data.map((pattern: any) => {
    // Safely extract values with fallbacks
    const category = safeGet(pattern, "category", "pattern_category") || "wood"
    const finishType = safeGet(pattern, "finish_type") || "natural"
    const thumbnailUrl = safeGet(pattern, "thumbnail_url", "image_url")
    const textureUrl = safeGet(pattern, "texture_url")
    const priceFactor = safeGet(pattern, "price_factor") || 1.0
    const isPremium = safeGet(pattern, "is_premium") || false
    const basePrice = safeGet(pattern, "base_price") || 0
    const pricePerSqm = safeGet(pattern, "price_per_sqm") || 0
    const images = safeGet(pattern, "images") || []
    const availableDimensions = safeGet(pattern, "available_dimensions") || [
      { width: 2440, height: 1220, thickness: 18 },
    ]
    const waitTimeDays = safeGet(pattern, "wait_time_days") || 5
    const active = safeGet(pattern, "active", "is_active") !== false

    return {
      id: pattern.id,
      name: pattern.name || "Unnamed Material",
      description: pattern.description || "",
      category,
      finish_type: finishType,
      color_hex: safeGet(pattern, "color_hex"),
      thumbnail_url: thumbnailUrl,
      texture_url: textureUrl,
      price_factor: Number(priceFactor),
      length: safeGet(pattern, "length") ? Number(pattern.length) : undefined,
      width: safeGet(pattern, "width") ? Number(pattern.width) : undefined,
      thickness: safeGet(pattern, "thickness") ? Number(pattern.thickness) : undefined,
      texture_repeat_x: safeGet(pattern, "texture_repeat_x") ? Number(pattern.texture_repeat_x) : undefined,
      texture_repeat_y: safeGet(pattern, "texture_repeat_y") ? Number(pattern.texture_repeat_y) : undefined,
      is_premium: Boolean(isPremium),
      base_price: Number(basePrice),
      price_per_sqm: Number(pricePerSqm),
      images: Array.isArray(images) ? images : [],
      available_dimensions: Array.isArray(availableDimensions)
        ? availableDimensions
        : [{ width: 2440, height: 1220, thickness: 18 }],
      wait_time_days: Number(waitTimeDays),
      active: Boolean(active),
      created_at: pattern.created_at,
      updated_at: pattern.updated_at,
      created_by: pattern.created_by,
      material_type: category, // For compatibility
    }
  })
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
    const materials = transformPatternsToMaterials([data])
    return materials[0] || null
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

    // Check if user has admin role (allow in development)
    const isAdmin = await userHasRole("admin")
    if (!isAdmin && process.env.NODE_ENV !== "development") {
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

    // Get available columns to build insert data dynamically
    const availableColumns = await getAvailableColumns()

    // Prepare data for patterns table with only available columns
    const patternData: any = {
      name: materialData.name,
      description: materialData.description || "",
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }

    // Add optional columns only if they exist in the table
    if (availableColumns.includes("category")) {
      patternData.category = materialData.category || materialData.material_type || "wood"
    }
    if (availableColumns.includes("pattern_category")) {
      patternData.pattern_category = materialData.category || materialData.material_type || "wood"
    }
    if (availableColumns.includes("finish_type")) {
      patternData.finish_type = materialData.finish_type || "natural"
    }
    if (availableColumns.includes("color_hex")) {
      patternData.color_hex = materialData.color_hex
    }
    if (availableColumns.includes("thumbnail_url")) {
      patternData.thumbnail_url = materialData.thumbnail_url
    }
    if (availableColumns.includes("texture_url")) {
      patternData.texture_url = materialData.texture_url
    }
    if (availableColumns.includes("price_factor")) {
      patternData.price_factor = materialData.price_factor || 1.0
    }
    if (availableColumns.includes("length")) {
      patternData.length = materialData.length
    }
    if (availableColumns.includes("width")) {
      patternData.width = materialData.width
    }
    if (availableColumns.includes("thickness")) {
      patternData.thickness = materialData.thickness
    }
    if (availableColumns.includes("texture_repeat_x")) {
      patternData.texture_repeat_x = materialData.texture_repeat_x
    }
    if (availableColumns.includes("texture_repeat_y")) {
      patternData.texture_repeat_y = materialData.texture_repeat_y
    }
    if (availableColumns.includes("is_premium")) {
      patternData.is_premium = materialData.is_premium || false
    }
    if (availableColumns.includes("base_price")) {
      patternData.base_price = materialData.base_price
    }
    if (availableColumns.includes("price_per_sqm")) {
      patternData.price_per_sqm = materialData.price_per_sqm
    }
    if (availableColumns.includes("images")) {
      patternData.images = materialData.images || []
    }
    if (availableColumns.includes("available_dimensions")) {
      patternData.available_dimensions = materialData.available_dimensions || [
        { width: 2440, height: 1220, thickness: 18 },
      ]
    }
    if (availableColumns.includes("wait_time_days")) {
      patternData.wait_time_days = materialData.wait_time_days || 5
    }
    if (availableColumns.includes("active")) {
      patternData.active = materialData.active !== false
    }
    if (availableColumns.includes("is_active")) {
      patternData.is_active = materialData.active !== false
    }
    if (availableColumns.includes("created_by")) {
      patternData.created_by = user.id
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
    const materials = transformPatternsToMaterials([data])
    return materials[0]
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

    // Check if user has admin or operator role (allow in development)
    const isAdmin = await userHasRole("admin")
    const isOperator = await userHasRole("operator")

    if (!isAdmin && !isOperator && process.env.NODE_ENV !== "development") {
      throw new Error("Admin or operator privileges required to update materials")
    }

    // Get available columns to build update data dynamically
    const availableColumns = await getAvailableColumns()

    // Prepare updates for patterns table
    const patternUpdates: any = {
      updated_at: new Date().toISOString(),
    }

    // Add updates only for columns that exist
    if (updates.name !== undefined) patternUpdates.name = updates.name
    if (updates.description !== undefined) patternUpdates.description = updates.description

    if (updates.category !== undefined && availableColumns.includes("category")) {
      patternUpdates.category = updates.category
    }
    if (updates.category !== undefined && availableColumns.includes("pattern_category")) {
      patternUpdates.pattern_category = updates.category
    }
    if (updates.material_type !== undefined && availableColumns.includes("category")) {
      patternUpdates.category = updates.material_type
    }
    if (updates.material_type !== undefined && availableColumns.includes("pattern_category")) {
      patternUpdates.pattern_category = updates.material_type
    }

    if (updates.finish_type !== undefined && availableColumns.includes("finish_type")) {
      patternUpdates.finish_type = updates.finish_type
    }
    if (updates.color_hex !== undefined && availableColumns.includes("color_hex")) {
      patternUpdates.color_hex = updates.color_hex
    }
    if (updates.thumbnail_url !== undefined && availableColumns.includes("thumbnail_url")) {
      patternUpdates.thumbnail_url = updates.thumbnail_url
    }
    if (updates.texture_url !== undefined && availableColumns.includes("texture_url")) {
      patternUpdates.texture_url = updates.texture_url
    }
    if (updates.price_factor !== undefined && availableColumns.includes("price_factor")) {
      patternUpdates.price_factor = updates.price_factor
    }
    if (updates.length !== undefined && availableColumns.includes("length")) {
      patternUpdates.length = updates.length
    }
    if (updates.width !== undefined && availableColumns.includes("width")) {
      patternUpdates.width = updates.width
    }
    if (updates.thickness !== undefined && availableColumns.includes("thickness")) {
      patternUpdates.thickness = updates.thickness
    }
    if (updates.texture_repeat_x !== undefined && availableColumns.includes("texture_repeat_x")) {
      patternUpdates.texture_repeat_x = updates.texture_repeat_x
    }
    if (updates.texture_repeat_y !== undefined && availableColumns.includes("texture_repeat_y")) {
      patternUpdates.texture_repeat_y = updates.texture_repeat_y
    }
    if (updates.is_premium !== undefined && availableColumns.includes("is_premium")) {
      patternUpdates.is_premium = updates.is_premium
    }
    if (updates.base_price !== undefined && availableColumns.includes("base_price")) {
      patternUpdates.base_price = updates.base_price
    }
    if (updates.price_per_sqm !== undefined && availableColumns.includes("price_per_sqm")) {
      patternUpdates.price_per_sqm = updates.price_per_sqm
    }
    if (updates.images !== undefined && availableColumns.includes("images")) {
      patternUpdates.images = updates.images
    }
    if (updates.available_dimensions !== undefined && availableColumns.includes("available_dimensions")) {
      patternUpdates.available_dimensions = updates.available_dimensions
    }
    if (updates.wait_time_days !== undefined && availableColumns.includes("wait_time_days")) {
      patternUpdates.wait_time_days = updates.wait_time_days
    }
    if (updates.active !== undefined) {
      if (availableColumns.includes("active")) {
        patternUpdates.active = updates.active
      }
      if (availableColumns.includes("is_active")) {
        patternUpdates.is_active = updates.active
      }
    }

    const { data, error } = await supabase.from("patterns").update(patternUpdates).eq("id", id).select().single()

    if (error) {
      console.error("❌ Error updating material:", error)
      throw new Error(`Failed to update material: ${error.message}`)
    }

    console.log("✅ Material updated successfully")

    // Transform response to WoodMaterial format
    const materials = transformPatternsToMaterials([data])
    return materials[0]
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

    // Check if user has admin or operator role (allow in development)
    const isAdmin = await userHasRole("admin")
    const isOperator = await userHasRole("operator")

    if (!isAdmin && !isOperator && process.env.NODE_ENV !== "development") {
      throw new Error("Admin or operator privileges required to toggle material status")
    }

    // Get available columns
    const availableColumns = await getAvailableColumns()

    const updateData: any = {
      updated_at: new Date().toISOString(),
    }

    if (availableColumns.includes("active")) {
      updateData.active = active
    }
    if (availableColumns.includes("is_active")) {
      updateData.is_active = active
    }

    const { error } = await supabase.from("patterns").update(updateData).eq("id", id)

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

    // Check if user has admin role (allow in development)
    const isAdmin = await userHasRole("admin")
    if (!isAdmin && process.env.NODE_ENV !== "development") {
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
    const { data: uploadData, error: uploadError } = await supabase.storage.from("materials").upload(filePath, file)

    if (uploadError) {
      console.error("❌ Error uploading image:", uploadError)
      throw new Error(`Failed to upload image: ${uploadError.message}`)
    }

    // Get public URL
    const { data: urlData } = supabase.storage.from("materials").getPublicUrl(filePath)

    console.log("✅ Image uploaded successfully")
    return urlData.publicUrl
  } catch (error) {
    console.error("❌ Error in uploadWoodMaterialImage:", error)
    throw error
  }
}
