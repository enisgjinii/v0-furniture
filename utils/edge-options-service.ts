import { getSupabaseClient } from "@/utils/supabase-client"
import { requireAdminAccess } from "@/utils/admin-utils"

export interface EdgeOption {
  id: string
  name: string
  material?: string
  thickness?: number
  price_per_meter: number
  description?: string
  image_url?: string
  material_id?: string
  active: boolean
  created_at: string
  updated_at: string
  created_by?: string
}

export interface CreateEdgeOptionData {
  name: string
  material?: string
  thickness?: number
  price_per_meter: number
  description?: string
  image_url?: string
  material_id?: string
  active?: boolean
}

export interface UpdateEdgeOptionData extends Partial<CreateEdgeOptionData> {
  id: string
}

// Available storage buckets in order of preference
const STORAGE_BUCKETS = ["materials", "public", "images", "gallery", "hardware"]

async function checkBucketAccess(bucketId: string): Promise<boolean> {
  try {
    const supabase = getSupabaseClient()
    const { data, error } = await supabase.storage.from(bucketId).list("", { limit: 1 })
    if (error) {
      console.error(`Error accessing bucket ${bucketId}:`, error)
      return false
    }
    return true
  } catch (error) {
    console.error(`Exception when accessing bucket ${bucketId}:`, error)
    return false
  }
}

/**
 * Get all edge options
 */
export async function getAllEdgeOptions(includeInactive = false): Promise<EdgeOption[]> {
  try {
    console.log("EdgeOptionsService: Fetching all edge options, includeInactive:", includeInactive)

    const supabase = getSupabaseClient()

    let query = supabase.from("edge_options").select("*").order("name")

    if (!includeInactive) {
      query = query.eq("active", true)
    }

    const { data, error } = await query

    if (error) {
      console.error("EdgeOptionsService: Error fetching edge options:", error)
      throw new Error(`Failed to fetch edge options: ${error.message}`)
    }

    console.log("EdgeOptionsService: Fetched edge options:", data?.length || 0)
    return data || []
  } catch (error) {
    console.error("EdgeOptionsService: Error in getAllEdgeOptions:", error)
    throw error
  }
}

/**
 * Get edge option by ID
 */
export async function getEdgeOptionById(id: string): Promise<EdgeOption | null> {
  try {
    console.log("EdgeOptionsService: Fetching edge option by ID:", id)

    const supabase = getSupabaseClient()

    const { data, error } = await supabase.from("edge_options").select("*").eq("id", id).single()

    if (error) {
      if (error.code === "PGRST116") {
        return null // Not found
      }
      console.error("EdgeOptionsService: Error fetching edge option:", error)
      throw new Error(`Failed to fetch edge option: ${error.message}`)
    }

    return data
  } catch (error) {
    console.error("EdgeOptionsService: Error in getEdgeOptionById:", error)
    throw error
  }
}

/**
 * Create new edge option
 */
export async function createEdgeOption(edgeData: CreateEdgeOptionData): Promise<EdgeOption> {
  try {
    await requireAdminAccess()

    console.log("EdgeOptionsService: Creating edge option:", edgeData)

    const supabase = getSupabaseClient()

    // Get current user
    const {
      data: { user },
    } = await supabase.auth.getUser()

    const { data, error } = await supabase
      .from("edge_options")
      .insert({
        ...edgeData,
        active: edgeData.active ?? true,
        created_by: user?.id,
      })
      .select()
      .single()

    if (error) {
      console.error("EdgeOptionsService: Error creating edge option:", error)
      throw new Error(`Failed to create edge option: ${error.message}`)
    }

    console.log("EdgeOptionsService: Created edge option:", data.id)
    return data
  } catch (error) {
    console.error("EdgeOptionsService: Error in createEdgeOption:", error)
    throw error
  }
}

/**
 * Update edge option
 */
export async function updateEdgeOption(updateData: UpdateEdgeOptionData): Promise<EdgeOption> {
  try {
    await requireAdminAccess()

    console.log("EdgeOptionsService: Updating edge option:", updateData.id)

    const supabase = getSupabaseClient()

    const { id, ...updateFields } = updateData

    const { data, error } = await supabase
      .from("edge_options")
      .update({
        ...updateFields,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single()

    if (error) {
      console.error("EdgeOptionsService: Error updating edge option:", error)
      throw new Error(`Failed to update edge option: ${error.message}`)
    }

    console.log("EdgeOptionsService: Updated edge option:", data.id)
    return data
  } catch (error) {
    console.error("EdgeOptionsService: Error in updateEdgeOption:", error)
    throw error
  }
}

/**
 * Delete edge option
 */
export async function deleteEdgeOption(id: string): Promise<boolean> {
  try {
    await requireAdminAccess()

    console.log("EdgeOptionsService: Deleting edge option:", id)

    const supabase = getSupabaseClient()

    // Get the edge option first to check for image
    const edgeOption = await getEdgeOptionById(id)

    // Delete the record
    const { error } = await supabase.from("edge_options").delete().eq("id", id)

    if (error) {
      console.error("EdgeOptionsService: Error deleting edge option:", error)
      throw new Error(`Failed to delete edge option: ${error.message}`)
    }

    // Delete associated image if exists
    if (edgeOption?.image_url) {
      try {
        await deleteEdgeImage(edgeOption.image_url)
      } catch (imageError) {
        console.warn("EdgeOptionsService: Failed to delete image:", imageError)
        // Don't throw - the main record is deleted
      }
    }

    console.log("EdgeOptionsService: Deleted edge option:", id)
    return true
  } catch (error) {
    console.error("EdgeOptionsService: Error in deleteEdgeOption:", error)
    throw error
  }
}

/**
 * Toggle edge option active status
 */
export async function toggleEdgeOptionStatus(id: string, active: boolean): Promise<boolean> {
  try {
    await requireAdminAccess()

    console.log("EdgeOptionsService: Toggling edge option status:", id, "to", active)

    const supabase = getSupabaseClient()

    const { error } = await supabase
      .from("edge_options")
      .update({
        active,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)

    if (error) {
      console.error("EdgeOptionsService: Error toggling edge option status:", error)
      throw new Error(`Failed to toggle edge option status: ${error.message}`)
    }

    console.log("EdgeOptionsService: Toggled edge option status:", id)
    return true
  } catch (error) {
    console.error("EdgeOptionsService: Error in toggleEdgeOptionStatus:", error)
    throw error
  }
}

/**
 * Upload edge option image
 */
export async function uploadEdgeImage(file: File, edgeId?: string): Promise<string> {
  try {
    await requireAdminAccess()

    console.log(`📸 Starting edge image upload for edge ${edgeId}`)

    // Check if user is authenticated
    const supabase = getSupabaseClient()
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

    // Use materials bucket for edge images
    const bucketId = "materials"

    // Check if bucket is accessible
    const isAccessible = await checkBucketAccess(bucketId)
    if (!isAccessible) {
      throw new Error("Materials storage bucket is not accessible. Please check your Supabase storage configuration.")
    }

    // Generate unique filename with proper path structure
    const fileExt = file.name.split(".").pop()?.toLowerCase() || "jpg"
    const fileName = `edge-${edgeId || Date.now()}-${Math.random().toString(36).substring(2)}.${fileExt}`
    const filePath = `edges/${fileName}` // Store under materials/edges/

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

    console.log("✅ Edge image uploaded successfully:", urlData.publicUrl)
    return urlData.publicUrl
  } catch (error) {
    console.error("❌ Edge image upload failed:", error)
    throw error
  }
}

/**
 * Delete edge option image
 */
export async function deleteEdgeImage(imageUrl: string): Promise<boolean> {
  try {
    await requireAdminAccess()

    if (!imageUrl) return true

    console.log(`🗑️ Deleting edge image: ${imageUrl}`)

    const supabase = getSupabaseClient()

    // Extract file path from URL
    const urlParts = imageUrl.split("/")
    const bucketId = "materials"

    // Find the path after the bucket name in the URL
    const bucketIndex = urlParts.findIndex((part) => part === bucketId)
    if (bucketIndex === -1) {
      console.log("Could not determine file path from URL")
      return true
    }

    const filePath = urlParts.slice(bucketIndex + 1).join("/")

    if (!filePath.startsWith("edges/")) {
      console.log("Image is not in edges folder, skipping deletion")
      return true
    }

    console.log(`📁 Delete path: ${filePath} from bucket: ${bucketId}`)

    const { error } = await supabase.storage.from(bucketId).remove([filePath])

    if (error) {
      console.error("❌ Error deleting edge image:", error)
      throw new Error(`Failed to delete image: ${error.message}`)
    }

    console.log("✅ Edge image deleted successfully")
    return true
  } catch (error) {
    console.error("❌ Exception deleting edge image:", error)
    throw error
  }
}

/**
 * Get edge options by material ID
 */
export async function getEdgeOptionsByMaterial(materialId: string): Promise<EdgeOption[]> {
  try {
    console.log("EdgeOptionsService: Fetching edge options for material:", materialId)

    const supabase = getSupabaseClient()

    const { data, error } = await supabase
      .from("edge_options")
      .select("*")
      .eq("material_id", materialId)
      .eq("active", true)
      .order("name")

    if (error) {
      console.error("EdgeOptionsService: Error fetching edge options by material:", error)
      throw new Error(`Failed to fetch edge options: ${error.message}`)
    }

    return data || []
  } catch (error) {
    console.error("EdgeOptionsService: Error in getEdgeOptionsByMaterial:", error)
    throw error
  }
}
