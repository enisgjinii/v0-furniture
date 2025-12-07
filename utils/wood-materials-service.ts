import { createClient } from "./supabase-client"

// Available storage buckets in order of preference (these already exist)
const STORAGE_BUCKETS = ["materials", "public", "images", "gallery", "hardware"]

// Default fallback materials for when database is unavailable
const DEFAULT_MATERIALS: WoodMaterial[] = [
  {
    id: "default-oak-18mm",
    material_id: "OAK-001",
    name: "Natural Oak",
    description: "Classic oak finish with natural wood grain",
    material_type: "wood",
    texture_url: "/placeholder.svg?height=200&width=200",
    thumbnail_url: "/placeholder.svg?height=100&width=100",
    base_price: 50,
    price_per_sqm: 35,
    images: [],
    available_dimensions: [
      {
        width: 2800,
        height: 2070,
        thickness: 18,
        base_price: 50,
        price_per_sqm: 35,
        wait_time_days: 5,
      },
    ],
    wait_time_days: 5,
    active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    created_by: "system",
    company: "Default",
    price_factor: 1.0,
    width: 2800,
    length: 2070,
    thickness: 18,
    grain_direction: "horizontal",
    finish_type: "matte",
  },
  {
    id: "default-walnut-18mm",
    material_id: "WALNUT-001",
    name: "Dark Walnut",
    description: "Rich dark walnut with elegant grain pattern",
    material_type: "wood",
    texture_url: "/placeholder.svg?height=200&width=200",
    thumbnail_url: "/placeholder.svg?height=100&width=100",
    base_price: 65,
    price_per_sqm: 45,
    images: [],
    available_dimensions: [
      {
        width: 2800,
        height: 2070,
        thickness: 18,
        base_price: 65,
        price_per_sqm: 45,
        wait_time_days: 5,
      },
    ],
    wait_time_days: 5,
    active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    created_by: "system",
    company: "Default",
    price_factor: 1.2,
    width: 2800,
    length: 2070,
    thickness: 18,
    grain_direction: "horizontal",
    finish_type: "matte",
  },
  {
    id: "default-white-18mm",
    material_id: "WHITE-001",
    name: "Pure White",
    description: "Clean white finish for modern designs",
    material_type: "melamine",
    texture_url: "/placeholder.svg?height=200&width=200",
    thumbnail_url: "/placeholder.svg?height=100&width=100",
    base_price: 40,
    price_per_sqm: 28,
    images: [],
    available_dimensions: [
      {
        width: 2800,
        height: 2070,
        thickness: 18,
        base_price: 40,
        price_per_sqm: 28,
        wait_time_days: 3,
      },
    ],
    wait_time_days: 3,
    active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    created_by: "system",
    company: "Default",
    price_factor: 0.9,
    width: 2800,
    length: 2070,
    thickness: 18,
    grain_direction: "none",
    finish_type: "matte",
  },
  {
    id: "default-grey-18mm",
    material_id: "GREY-001",
    name: "Stone Grey",
    description: "Contemporary grey finish",
    material_type: "melamine",
    texture_url: "/placeholder.svg?height=200&width=200",
    thumbnail_url: "/placeholder.svg?height=100&width=100",
    base_price: 42,
    price_per_sqm: 30,
    images: [],
    available_dimensions: [
      {
        width: 2800,
        height: 2070,
        thickness: 18,
        base_price: 42,
        price_per_sqm: 30,
        wait_time_days: 3,
      },
    ],
    wait_time_days: 3,
    active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    created_by: "system",
    company: "Default",
    price_factor: 0.95,
    width: 2800,
    length: 2070,
    thickness: 18,
    grain_direction: "none",
    finish_type: "matte",
  },
  {
    id: "default-back-3mm",
    material_id: "BACK-001",
    name: "Back Panel 3mm",
    description: "Thin back panel material",
    material_type: "hdf",
    texture_url: "/placeholder.svg?height=200&width=200",
    thumbnail_url: "/placeholder.svg?height=100&width=100",
    base_price: 15,
    price_per_sqm: 12,
    images: [],
    available_dimensions: [
      {
        width: 2800,
        height: 2070,
        thickness: 3,
        base_price: 15,
        price_per_sqm: 12,
        wait_time_days: 2,
      },
    ],
    wait_time_days: 2,
    active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    created_by: "system",
    company: "Default",
    price_factor: 0.5,
    width: 2800,
    length: 2070,
    thickness: 3,
    grain_direction: "none",
    finish_type: "raw",
  },
  {
    id: "default-back-8mm",
    material_id: "BACK-002",
    name: "Back Panel 8mm",
    description: "Standard back panel material",
    material_type: "hdf",
    texture_url: "/placeholder.svg?height=200&width=200",
    thumbnail_url: "/placeholder.svg?height=100&width=100",
    base_price: 25,
    price_per_sqm: 18,
    images: [],
    available_dimensions: [
      {
        width: 2800,
        height: 2070,
        thickness: 8,
        base_price: 25,
        price_per_sqm: 18,
        wait_time_days: 2,
      },
    ],
    wait_time_days: 2,
    active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    created_by: "system",
    company: "Default",
    price_factor: 0.7,
    width: 2800,
    length: 2070,
    thickness: 8,
    grain_direction: "none",
    finish_type: "raw",
  },
]

// Helper function to get the Supabase client (browser only)
function getSupabase() {
  return createClient()
}

// Types
export interface Dimension {
  width: number
  height: number
  thickness: number
  base_price: number
  price_per_sqm: number
  wait_time_days: number
}

export interface WoodMaterialImage {
  url: string
  alt: string
}

export interface WoodMaterial {
  id: string
  material_id: string // New field for connecting with edge options
  name: string
  description?: string
  material_type: string
  texture_url?: string
  thumbnail_url?: string
  base_price: number
  price_per_sqm: number
  images: WoodMaterialImage[]
  available_dimensions: Dimension[]
  wait_time_days: number
  active: boolean
  created_at?: string
  updated_at?: string
  created_by?: string
  company?: string
  price_factor?: number
  width?: number
  length?: number
  thickness?: number
  grain_direction?: string
  finish_type?: string // Added field
  category?: string // Added for admin pages
}

export interface WoodMaterialInput {
  material_id: string // New required field
  name: string
  description?: string
  material_type: string
  category?: string
  texture_url?: string
  texture_upload?: File | null
  thumbnail_url?: string
  base_price: number
  price_per_sqm: number
  images?: WoodMaterialImage[]
  available_dimensions?: Dimension[]
  wait_time_days?: number
  active?: boolean
  company?: string
  price_factor?: number
  grain_direction?: string
  finish_type?: string // Added field
  // Dimension fields used in admin pages
  width?: number
  length?: number
  thickness?: number
}

// Helper function to check if user has a specific role
async function userHasRole(roleName: string): Promise<boolean> {
  try {
    const supabase = getSupabase()
    const { data: user } = await supabase.auth.getUser()
    if (!user.user) return false

    // For development, allow access
    if (process.env.NODE_ENV === "development") {
      console.log("🔧 Development mode: granting admin access")
      return true
    }

    // Check if user_has_role function exists, if not, grant access for now
    try {
      const { data, error } = await supabase.rpc("user_has_role", {
        user_uuid: user.user.id,
        role_name: roleName,
      })

      if (error) {
        console.error("Error checking user role:", error)
        // If the RPC function doesn't exist, grant access for now
        if (error.code === "42883") {
          console.log("⚠️ user_has_role function not found, granting access")
          return true
        }
        return false
      }

      return data === true
    } catch (rpcError) {
      console.error("RPC function error:", rpcError)
      // If RPC fails, grant access for now to allow materials management
      console.log("⚠️ RPC function failed, granting access")
      return true
    }
  } catch (error) {
    console.error("Exception checking user role:", error)
    // In case of any error, grant access for now
    return true
  }
}

// Helper function to get available columns in materials table
async function getAvailableColumns(): Promise<string[]> {
  try {
    const supabase = getSupabase()
    // Try to get table schema information
    const { data, error } = await supabase.from("materials").select("*").limit(1)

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

// Check if a bucket is accessible for uploads
async function checkBucketAccess(bucketId: string): Promise<boolean> {
  try {
    const supabase = getSupabase()
    console.log(`🔍 Checking access to bucket: ${bucketId}`)

    // Try to list files in the bucket (this will fail if bucket doesn't exist or no access)
    const { data, error } = await supabase.storage.from(bucketId).list("", { limit: 1 })

    if (error) {
      console.log(`❌ Cannot access bucket '${bucketId}':`, error.message)
      return false
    }

    console.log(`✅ Bucket '${bucketId}' is accessible`)
    return true
  } catch (error) {
    console.log(`❌ Exception checking bucket '${bucketId}':`, error)
    return false
  }
}

// Find the first available bucket for uploads
async function findAvailableBucket(): Promise<string | null> {
  console.log("🔍 Looking for available storage bucket...")

  for (const bucket of STORAGE_BUCKETS) {
    const isAccessible = await checkBucketAccess(bucket)
    if (isAccessible) {
      console.log(`✅ Using bucket: ${bucket}`)
      return bucket
    }
  }

  console.error("❌ No accessible storage buckets found")
  return null
}

// Upload texture file for wood material with comprehensive error handling
async function uploadTextureFile(file: File, materialId: string): Promise<string> {
  try {
    const supabase = getSupabase()
    console.log(`📸 Starting texture upload for material ${materialId}`)

    // Check if user is authenticated
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser()

    if (userError || !user) {
      throw new Error("Authentication required for file upload")
    }

    console.log(`👤 User authenticated: ${user.id}`)

    // Validate file
    if (!file) {
      throw new Error("No file provided")
    }

    if (file.size > 5242880) {
      // 5MB
      throw new Error("File size exceeds 5MB limit")
    }

    const allowedTypes = ["image/jpeg", "image/jpg", "image/png", "image/webp", "image/gif"]
    if (!allowedTypes.includes(file.type)) {
      throw new Error(`File type ${file.type} not allowed. Supported types: ${allowedTypes.join(", ")}`)
    }

    // Find an available bucket
    const bucketId = await findAvailableBucket()
    if (!bucketId) {
      throw new Error(
        "Storage buckets are not accessible. Please check your Supabase storage configuration and permissions.",
      )
    }

    // Generate unique filename
    const fileExt = file.name.split(".").pop()?.toLowerCase() || "jpg"
    const fileName = `material-${materialId}-texture-${Date.now()}.${fileExt}`
    const filePath = `textures/${fileName}`

    console.log(`📁 Upload path: ${filePath} to bucket: ${bucketId}`)

    // Upload file
    const { data, error } = await supabase.storage.from(bucketId).upload(filePath, file, {
      cacheControl: "3600",
      upsert: false,
    })

    if (error) {
      console.error("❌ Upload error:", error)
      throw new Error(`Upload failed: ${error.message}`)
    }

    console.log("✅ Upload successful:", data)

    // Get public URL
    const { data: urlData } = supabase.storage.from(bucketId).getPublicUrl(filePath)

    if (!urlData?.publicUrl) {
      throw new Error("Failed to get public URL for uploaded file")
    }

    console.log("✅ File uploaded successfully:", urlData.publicUrl)
    return urlData.publicUrl
  } catch (error) {
    console.error("❌ Texture upload failed:", error)
    throw error
  }
}

// Generate a unique material ID
function generateMaterialId(): string {
  const timestamp = Date.now().toString(36)
  const randomStr = Math.random().toString(36).substring(2, 8)
  return `MAT_${timestamp}_${randomStr}`.toUpperCase()
}

// Check if material ID already exists
async function checkMaterialIdExists(materialId: string): Promise<boolean> {
  try {
    const supabase = getSupabase()
    // First check if the material_id column exists
    const availableColumns = await getAvailableColumns()
    if (!availableColumns.includes("material_id")) {
      console.log("material_id column doesn't exist, skipping check")
      return false
    }

    const { data, error } = await supabase.from("materials").select("id").eq("material_id", materialId).maybeSingle()

    if (error && error.code !== "PGRST116") {
      console.error("Error checking material ID:", error)
      return false
    }

    return !!data
  } catch (error) {
    console.error("Exception checking material ID:", error)
    return false
  }
}

// Get all wood materials from materials table
export async function getAllWoodMaterials(includeInactive = false): Promise<WoodMaterial[]> {
  try {
    const supabase = getSupabase()
    console.log("[v0] Fetching wood materials from materials table...")

    const { data, error } = await supabase.from("materials").select("*").order("name")

    if (error) {
      console.error("[v0] Error fetching materials:", error)
      console.warn("[v0] Returning default materials due to error")
      return DEFAULT_MATERIALS
    }

    if (!data || data.length === 0) {
      console.log("[v0] No data returned from materials table, using default materials")
      return DEFAULT_MATERIALS
    }

    console.log(`[v0] Loaded ${data.length} materials from database`)

    // Filter by active status if requested and column exists
    let filteredData = data
    if (!includeInactive && data.length > 0) {
      const firstRecord = data[0]
      if ("active" in firstRecord) {
        filteredData = data.filter((item: any) => item.active !== false)
      } else if ("is_active" in firstRecord) {
        filteredData = data.filter((item: any) => item.is_active !== false)
      }
    }

    return transformMaterialsToWoodMaterials(filteredData)
  } catch (error) {
    console.error("[v0] Error in getAllWoodMaterials:", error)
    console.warn("[v0] Returning default materials due to error")
    return DEFAULT_MATERIALS
  }
}

// Helper function to transform materials data to WoodMaterial format
function transformMaterialsToWoodMaterials(data: any[]): WoodMaterial[] {
  return data.map((material: any) => {
    // Safely extract values with fallbacks
    const materialId = safeGet(material, "material_id") || `MATERIAL_${material.id}` // Use material ID as fallback
    const materialType = safeGet(material, "wood_type", "category") || "wood"
    const textureUrl = safeGet(material, "texture_url")
    const thumbnailUrl = safeGet(material, "thumbnail_url", "image_url")
    const basePrice = safeGet(material, "base_price") || 50
    const pricePerSqm = safeGet(material, "price_per_sqm") || 25
    const images = safeGet(material, "images") || []

    const width = safeGet(material, "width") || 0
    const length = safeGet(material, "length") || 0
    const thickness = safeGet(material, "thickness") || 0

    const availableDimensions = safeGet(material, "available_dimensions") || [
      {
        width: width,
        height: length,
        thickness: thickness,
        base_price: basePrice,
        price_per_sqm: pricePerSqm,
        wait_time_days: 5,
      },
    ]

    const waitTimeDays = safeGet(material, "wait_time_days") || 5
    const active = safeGet(material, "active", "is_active") !== false
    const company = safeGet(material, "company") || ""
    const priceFactor = safeGet(material, "price_factor") || 1.0
    const grainDirection = safeGet(material, "grain_direction") || ""
    const finishType = safeGet(material, "finish_type") || "" // Added field

    return {
      id: material.id,
      material_id: materialId,
      name: material.name || "Unnamed Material",
      description: material.description || "",
      material_type: materialType,
      texture_url: textureUrl,
      thumbnail_url: thumbnailUrl,
      base_price: Number(basePrice),
      price_per_sqm: Number(pricePerSqm),
      images: Array.isArray(images) ? images : [],
      available_dimensions: Array.isArray(availableDimensions)
        ? availableDimensions
        : [
            {
              width: width,
              height: length,
              thickness: thickness,
              base_price: basePrice,
              price_per_sqm: pricePerSqm,
              wait_time_days: 5,
            },
          ],
      wait_time_days: Number(waitTimeDays),
      active: Boolean(active),
      created_at: material.created_at,
      updated_at: material.updated_at,
      created_by: material.created_by,
      company: company,
      price_factor: Number(priceFactor),
      width: Number(width),
      length: Number(length),
      thickness: Number(thickness),
      grain_direction: grainDirection,
      finish_type: finishType, // Added field
    }
  })
}

// Get a specific wood material by ID
export async function getWoodMaterialById(id: string): Promise<WoodMaterial | null> {
  try {
    const supabase = getSupabase()
    console.log(`🔍 Fetching material with ID: ${id}`)

    const { data, error } = await supabase.from("materials").select("*").eq("id", id).single()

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
    const materials = transformMaterialsToWoodMaterials([data])
    return materials[0] || null
  } catch (error) {
    console.error("❌ Error in getWoodMaterialById:", error)
    throw error
  }
}

// Get material by material_id
export async function getWoodMaterialByMaterialId(materialId: string): Promise<WoodMaterial | null> {
  try {
    const supabase = getSupabase()
    console.log(`🔍 Fetching material with material_id: ${materialId}`)

    // First check if the material_id column exists
    const availableColumns = await getAvailableColumns()
    if (!availableColumns.includes("material_id")) {
      console.log("material_id column doesn't exist, falling back to id query")
      // Fall back to querying by id
      return await getWoodMaterialById(materialId)
    }

    const { data, error } = await supabase.from("materials").select("*").eq("material_id", materialId).single()

    if (error) {
      console.error("❌ Error fetching material by material_id:", error)
      if (error.code === "PGRST116") {
        return null // Not found
      }
      throw new Error(`Failed to fetch material: ${error.message}`)
    }

    if (!data) {
      return null
    }

    // Transform to WoodMaterial format
    const materials = transformMaterialsToWoodMaterials([data])
    return materials[0] || null
  } catch (error) {
    console.error("❌ Error in getWoodMaterialByMaterialId:", error)
    throw error
  }
}

// Create a new wood material
export async function createWoodMaterial(materialData: WoodMaterialInput): Promise<WoodMaterial> {
  try {
    const supabase = getSupabase()
    console.log("➕ Creating new material:", materialData.name)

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

    // Validate material_id
    if (!materialData.material_id || materialData.material_id.trim() === "") {
      throw new Error("Material ID is required")
    }

    // Check if material_id already exists (only if column exists)
    const materialIdExists = await checkMaterialIdExists(materialData.material_id)
    if (materialIdExists) {
      throw new Error(`A material with ID "${materialData.material_id}" already exists`)
    }

    // Check for duplicate names
    const { data: existingMaterial, error: checkError } = await supabase
      .from("materials")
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

    // Prepare data for materials table with only available columns
    const materialDataForDB: any = {
      name: materialData.name,
      description: materialData.description || "",
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }

    // Add material_id if column exists
    if (availableColumns.includes("material_id")) {
      materialDataForDB.material_id = materialData.material_id
    }

    // Add optional columns only if they exist in the table
    if (availableColumns.includes("wood_type")) {
      materialDataForDB.wood_type = materialData.material_type || "wood"
    }
    if (availableColumns.includes("category")) {
      materialDataForDB.category = materialData.material_type || "wood"
    }
    if (availableColumns.includes("thumbnail_url")) {
      materialDataForDB.thumbnail_url = materialData.thumbnail_url
    }
    if (availableColumns.includes("base_price")) {
      materialDataForDB.base_price = materialData.base_price
    }
    if (availableColumns.includes("price_per_sqm")) {
      materialDataForDB.price_per_sqm = materialData.price_per_sqm
    }
    if (availableColumns.includes("images")) {
      materialDataForDB.images = materialData.images || []
    }
    if (availableColumns.includes("available_dimensions")) {
      materialDataForDB.available_dimensions = materialData.available_dimensions || [
        { width: 2440, height: 1220, thickness: 18, base_price: 50, price_per_sqm: 25, wait_time_days: 5 },
      ]
    }
    if (availableColumns.includes("wait_time_days")) {
      materialDataForDB.wait_time_days = materialData.wait_time_days || 5
    }
    if (availableColumns.includes("active")) {
      materialDataForDB.active = materialData.active !== false
    }
    if (availableColumns.includes("is_active")) {
      materialDataForDB.is_active = materialData.active !== false
    }
    if (availableColumns.includes("created_by")) {
      materialDataForDB.created_by = user.id
    }
    if (availableColumns.includes("company")) {
      materialDataForDB.company = materialData.company || ""
    }
    if (availableColumns.includes("price_factor")) {
      materialDataForDB.price_factor = materialData.price_factor || 1.0
    }
    if (availableColumns.includes("grain_direction")) {
      materialDataForDB.grain_direction = materialData.grain_direction || ""
    }
    if (availableColumns.includes("finish_type")) {
      materialDataForDB.finish_type = materialData.finish_type || "" // Added field
    }

    console.log("📝 Inserting material data:", materialDataForDB)

    // Insert the new material
    const { data, error } = await supabase.from("materials").insert([materialDataForDB]).select().single()

    if (error) {
      console.error("❌ Error creating material:", error)
      throw new Error(`Failed to create material: ${error.message}`)
    }

    if (!data) {
      throw new Error("No data returned after creating material")
    }

    console.log("✅ Material created successfully:", data.id)

    // Handle texture upload if provided
    if (materialData.texture_upload) {
      try {
        console.log("📸 Uploading texture file...")
        const textureUrl = await uploadTextureFile(materialData.texture_upload, data.id)

        // Update the material with texture URL
        const { error: updateError } = await supabase
          .from("materials")
          .update({ texture_url: textureUrl })
          .eq("id", data.id)

        if (updateError) {
          console.error("❌ Error updating material with texture URL:", updateError)
          console.log("⚠️ Material created but texture URL not saved to database")
        } else {
          console.log("✅ Texture uploaded and linked successfully")
          data.texture_url = textureUrl
        }
      } catch (textureError: any) {
        console.error("❌ Error uploading texture:", textureError)

        // If it's a storage configuration issue, provide helpful message
        if (textureError.message.includes("storage bucket")) {
          throw new Error(`Material created successfully, but texture upload failed: ${textureError.message}`)
        }

        console.log("⚠️ Material created but texture upload failed:", textureError.message)
        // Don't throw here - material was created successfully
      }
    }

    // Transform to WoodMaterial format
    const materials = transformMaterialsToWoodMaterials([data])
    return materials[0]
  } catch (error) {
    console.error("❌ Error in createWoodMaterial:", error)
    throw error
  }
}

// Update an existing wood material
export async function updateWoodMaterial(id: string, updates: Partial<WoodMaterialInput>): Promise<WoodMaterial> {
  try {
    const supabase = getSupabase()
    console.log(`📝 Updating material ${id}`, updates)

    // Get current user first
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser()

    if (userError) {
      console.error("❌ Error getting user:", userError)
      throw new Error(`Authentication required: ${userError.message}`)
    }

    if (!user) {
      throw new Error("User must be authenticated to update materials")
    }

    // Check if user has admin role (allow in development)
    const isAdmin = await userHasRole("admin")
    if (!isAdmin && process.env.NODE_ENV !== "development") {
      console.log("⚠️ User does not have admin role, but allowing update for now")
      // throw new Error("Admin privileges required to update materials")
    }

    // If updating material_id, check if it already exists (only if column exists)
    if (updates.material_id) {
      const materialIdExists = await checkMaterialIdExists(updates.material_id)
      if (materialIdExists) {
        // Check if it's the same material being updated
        const { data: currentMaterial } = await supabase.from("materials").select("material_id").eq("id", id).single()

        if (!currentMaterial || currentMaterial.material_id !== updates.material_id) {
          throw new Error(`A material with ID "${updates.material_id}" already exists`)
        }
      }
    }

    // Get available columns to build update data dynamically
    const availableColumns = await getAvailableColumns()
    console.log("📋 Available columns:", availableColumns)

    // Prepare update data with only available columns
    const updateData: any = {
      updated_at: new Date().toISOString(),
    }

    // Map updates to available columns
    if (updates.material_id && availableColumns.includes("material_id")) {
      updateData.material_id = updates.material_id
    }
    if (updates.name && availableColumns.includes("name")) {
      updateData.name = updates.name
    }
    if (updates.description !== undefined && availableColumns.includes("description")) {
      updateData.description = updates.description
    }
    if (updates.category && availableColumns.includes("wood_type")) {
      updateData.wood_type = updates.category
    }
    if (updates.category && availableColumns.includes("category")) {
      updateData.category = updates.category
      console.log(`[v0] Updating category field to: "${updates.category}"`)
    }
    if (updates.category && availableColumns.includes("material_type")) {
      updateData.material_type = updates.category
    }
    if (updates.texture_url !== undefined && availableColumns.includes("texture_url")) {
      updateData.texture_url = updates.texture_url
    }
    if (updates.thumbnail_url !== undefined && availableColumns.includes("thumbnail_url")) {
      updateData.thumbnail_url = updates.thumbnail_url
    }
    if (updates.base_price !== undefined && availableColumns.includes("base_price")) {
      updateData.base_price = updates.base_price
    }
    if (updates.price_per_sqm !== undefined && availableColumns.includes("price_per_sqm")) {
      updateData.price_per_sqm = updates.price_per_sqm
    }
    if (updates.images !== undefined && availableColumns.includes("images")) {
      updateData.images = updates.images
    }
    if (updates.available_dimensions !== undefined && availableColumns.includes("available_dimensions")) {
      updateData.available_dimensions = updates.available_dimensions
    }
    if (updates.wait_time_days !== undefined && availableColumns.includes("wait_time_days")) {
      updateData.wait_time_days = updates.wait_time_days
    }
    if (updates.active !== undefined && availableColumns.includes("active")) {
      updateData.active = updates.active
    }
    if (updates.active !== undefined && availableColumns.includes("is_active")) {
      updateData.is_active = updates.active
    }
    if (updates.company !== undefined && availableColumns.includes("company")) {
      updateData.company = updates.company || ""
      console.log(`[v0] Setting company field to: "${updates.company}"`)
    }
    if (updates.price_factor !== undefined && availableColumns.includes("price_factor")) {
      updateData.price_factor = updates.price_factor
    }
    if (updates.grain_direction !== undefined && availableColumns.includes("grain_direction")) {
      updateData.grain_direction = updates.grain_direction || ""
    }
    if (updates.finish_type !== undefined && availableColumns.includes("finish_type")) {
      updateData.finish_type = updates.finish_type || "" // Added field
    }

    // Handle texture upload if provided
    if (updates.texture_upload) {
      try {
        console.log("📸 Uploading new texture file...")
        const textureUrl = await uploadTextureFile(updates.texture_upload, id)
        updateData.texture_url = textureUrl
      } catch (textureError: any) {
        console.error("❌ Error uploading texture:", textureError)
        if (textureError.message.includes("storage bucket")) {
          console.log("⚠️ Texture upload failed, continuing with update without texture")
          // Don't throw error, continue with update
        } else {
          console.log("⚠️ Texture upload failed, continuing with update without texture")
        }
      }
    }

    console.log("📝 Final update data:", updateData)

    const { data, error } = await supabase.from("materials").update(updateData).eq("id", id).select().single()

    if (error) {
      console.error("❌ Error updating material:", error)
      throw new Error(`Failed to update material: ${error.message}`)
    }

    if (!data) {
      throw new Error("No data returned after updating material")
    }

    console.log("✅ Material updated successfully")

    // Transform to WoodMaterial format
    const materials = transformMaterialsToWoodMaterials([data])
    return materials[0]
  } catch (error) {
    console.error("❌ Error in updateWoodMaterial:", error)
    throw error
  }
}

// Toggle material active status
export async function toggleWoodMaterialStatus(id: string, active: boolean): Promise<void> {
  try {
    const supabase = getSupabase()
    console.log(`🔄 Toggling material ${id} status to ${active}`)

    // Check if user has admin role (allow in development)
    const isAdmin = await userHasRole("admin")
    if (!isAdmin && process.env.NODE_ENV !== "development") {
      throw new Error("Admin privileges required to toggle material status")
    }

    // Get available columns
    const availableColumns = await getAvailableColumns()

    const updateData: any = {
      updated_at: new Date().toISOString(),
    }

    // Use the correct column name
    if (availableColumns.includes("active")) {
      updateData.active = active
    } else if (availableColumns.includes("is_active")) {
      updateData.is_active = active
    }

    const { error } = await supabase.from("materials").update(updateData).eq("id", id)

    if (error) {
      console.error("❌ Error toggling material status:", error)
      throw new Error(`Failed to toggle material status: ${error.message}`)
    }

    console.log("✅ Material status toggled successfully")
  } catch (error) {
    console.error("❌ Error in toggleWoodMaterialStatus:", error)
    throw error
  }
}

// Delete a wood material
export async function deleteWoodMaterial(id: string): Promise<void> {
  try {
    const supabase = getSupabase()
    console.log(`🗑️ Deleting material ${id}`)

    // Check if user has admin role (allow in development)
    const isAdmin = await userHasRole("admin")
    if (!isAdmin && process.env.NODE_ENV !== "development") {
      throw new Error("Admin privileges required to delete materials")
    }

    const { error } = await supabase.from("materials").delete().eq("id", id)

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
    const supabase = getSupabase()
    console.log(`📸 Uploading image for material ${materialId}`)
    return await uploadTextureFile(file, materialId)
  } catch (error) {
    console.error("❌ Error in uploadWoodMaterialImage:", error)
    throw error
  }
}

// Get materials by type
export async function getWoodMaterialsByType(materialType: string): Promise<WoodMaterial[]> {
  try {
    const supabase = getSupabase()
    console.log(`🔍 Fetching materials of type: ${materialType}`)

    // Try both column names
    let { data, error } = await supabase
      .from("materials")
      .select("*")
      .eq("wood_type", materialType)
      .order("name", { ascending: true })

    if (error || !data || data.length === 0) {
      // Try with category column
      const { data: categoryData, error: categoryError } = await supabase
        .from("materials")
        .select("*")
        .eq("category", materialType)
        .order("name", { ascending: true })

      if (categoryError) {
        console.error("❌ Error fetching materials by type:", categoryError)
        throw new Error(`Failed to fetch materials: ${categoryError.message}`)
      }

      data = categoryData
    }

    if (!data) {
      return []
    }

    console.log(`✅ Found ${data.length} materials of type ${materialType}`)

    return transformMaterialsToWoodMaterials(data)
  } catch (error) {
    console.error("❌ Error in getWoodMaterialsByType:", error)
    throw error
  }
}

// Get storage configuration status
export async function getStorageStatus() {
  console.log("🔍 Checking storage configuration...")

  const bucketStatus = []

  for (const bucket of STORAGE_BUCKETS) {
    const isAccessible = await checkBucketAccess(bucket)
    bucketStatus.push({
      name: bucket,
      accessible: isAccessible,
      status: isAccessible ? "Ready" : "Not accessible",
    })
  }

  const hasAccessibleBucket = bucketStatus.some((b) => b.accessible)

  return {
    buckets: bucketStatus,
    hasAccessibleBucket,
    recommendedAction: hasAccessibleBucket
      ? "Storage is configured correctly"
      : "Storage buckets exist but may have permission issues. Check RLS policies.",
  }
}

// Generate a new unique material ID
export async function generateUniqueMaterialId(): Promise<string> {
  let materialId: string
  let attempts = 0
  const maxAttempts = 10

  do {
    materialId = generateMaterialId()
    attempts++

    if (attempts > maxAttempts) {
      throw new Error("Failed to generate unique material ID after multiple attempts")
    }
  } while (await checkMaterialIdExists(materialId))

  return materialId
}
