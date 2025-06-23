import { getSupabaseClient } from "@/utils/supabase-client"
import { hasRole } from "@/utils/role-utils"
import { uploadFile, linkFileToHardwareComponent, getHardwareComponentFiles } from "@/utils/file-storage-service"

export interface HardwareComponent {
  id: string
  type: string // 'handle', 'hinge', 'slider', 'leg', etc.
  name: string
  description?: string
  specifications: Record<string, any>
  price: number
  model_url?: string
  images: { url: string; alt?: string }[]
  thumbnail_url?: string
  inventory_count: number
  wait_time_days: number
  active: boolean
  metadata?: Record<string, any>
  created_at: string
  updated_at: string
  created_by: string
}

export interface HardwareComponentInput {
  type: string
  name: string
  description?: string
  specifications: Record<string, any>
  price: number
  model_url?: string
  images?: { url: string; alt?: string }[]
  thumbnail_url?: string
  inventory_count?: number
  wait_time_days?: number
  active?: boolean
  metadata?: Record<string, any>
}

/**
 * Get all hardware components with their associated files
 */
export async function getAllHardwareComponents(includeInactive = false): Promise<HardwareComponent[]> {
  try {
    const supabase = getSupabaseClient()

    let query = supabase.from("hardware_components").select("*").order("name")

    if (!includeInactive) {
      query = query.eq("active", true)
    }

    const { data, error } = await query

    if (error) {
      throw error
    }

    // Enhance with file information
    const componentsWithFiles = await Promise.all(
      data.map(async (component) => {
        const files = await getHardwareComponentFiles(component.id)
        const images = files
          .filter((f) => f.file_type === "image")
          .map((f) => ({ url: f.public_url || "", alt: f.file_name }))
        const thumbnail = files.find((f) => f.file_type === "thumbnail")
        const model = files.find((f) => f.file_type === "model")

        return {
          ...component,
          images,
          thumbnail_url: thumbnail?.public_url || null,
          model_url: model?.public_url || null,
        }
      }),
    )

    return componentsWithFiles as HardwareComponent[]
  } catch (error) {
    console.error("Error fetching hardware components:", error)
    return []
  }
}

/**
 * Get hardware components by type
 */
export async function getHardwareComponentsByType(type: string, includeInactive = false): Promise<HardwareComponent[]> {
  try {
    const supabase = getSupabaseClient()

    let query = supabase.from("hardware_components").select("*").eq("type", type).order("name")

    if (!includeInactive) {
      query = query.eq("active", true)
    }

    const { data, error } = await query

    if (error) {
      throw error
    }

    // Enhance with file information
    const componentsWithFiles = await Promise.all(
      data.map(async (component) => {
        const files = await getHardwareComponentFiles(component.id)
        const images = files
          .filter((f) => f.file_type === "image")
          .map((f) => ({ url: f.public_url || "", alt: f.file_name }))
        const thumbnail = files.find((f) => f.file_type === "thumbnail")
        const model = files.find((f) => f.file_type === "model")

        return {
          ...component,
          images,
          thumbnail_url: thumbnail?.public_url || null,
          model_url: model?.public_url || null,
        }
      }),
    )

    return componentsWithFiles as HardwareComponent[]
  } catch (error) {
    console.error(`Error fetching hardware components of type ${type}:`, error)
    return []
  }
}

/**
 * Get a hardware component by ID
 */
export async function getHardwareComponentById(id: string): Promise<HardwareComponent | null> {
  try {
    const supabase = getSupabaseClient()

    const { data, error } = await supabase.from("hardware_components").select("*").eq("id", id).single()

    if (error) {
      throw error
    }

    // Enhance with file information
    const files = await getHardwareComponentFiles(id)
    const images = files
      .filter((f) => f.file_type === "image")
      .map((f) => ({ url: f.public_url || "", alt: f.file_name }))
    const thumbnail = files.find((f) => f.file_type === "thumbnail")
    const model = files.find((f) => f.file_type === "model")

    return {
      ...data,
      images,
      thumbnail_url: thumbnail?.public_url || null,
      model_url: model?.public_url || null,
    } as HardwareComponent
  } catch (error) {
    console.error(`Error fetching hardware component with ID ${id}:`, error)
    return null
  }
}

/**
 * Create a new hardware component (admin only)
 */
export async function createHardwareComponent(component: HardwareComponentInput): Promise<HardwareComponent | null> {
  try {
    const isAdmin = await hasRole("admin")
    if (!isAdmin) {
      throw new Error("Only administrators can create hardware components")
    }

    const supabase = getSupabaseClient()

    const {
      data: { session },
    } = await supabase.auth.getSession()
    if (!session) {
      throw new Error("User not authenticated")
    }

    const { data, error } = await supabase
      .from("hardware_components")
      .insert([
        {
          ...component,
          inventory_count: component.inventory_count || 0,
          wait_time_days: component.wait_time_days || 5,
          active: component.active !== false,
          created_by: session.user.id,
          updated_at: new Date().toISOString(),
        },
      ])
      .select()
      .single()

    if (error) {
      throw error
    }

    return {
      ...data,
      images: [],
      thumbnail_url: null,
      model_url: null,
    } as HardwareComponent
  } catch (error) {
    console.error("Error creating hardware component:", error)
    throw error
  }
}

/**
 * Upload an image for a hardware component (admin only)
 */
export async function uploadHardwareComponentImage(file: File, componentId: string): Promise<string | null> {
  try {
    const isAdmin = await hasRole("admin")
    if (!isAdmin) {
      throw new Error("Only administrators can upload hardware component images")
    }

    // Validate file type
    if (!file.type.startsWith("image/")) {
      throw new Error("Please select a valid image file")
    }

    // Validate file size (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      throw new Error("Image file size must be less than 10MB")
    }

    // Generate unique file path
    const fileExtension = file.name.split(".").pop()?.toLowerCase() || "jpg"
    const fileName = `${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExtension}`
    const filePath = `hardware-components/${componentId}/${fileName}`

    // Upload file using our custom storage service
    const fileRecord = await uploadFile(file, "hardware-images", filePath)
    if (!fileRecord) {
      throw new Error("Failed to upload file")
    }

    // Link file to hardware component
    const linked = await linkFileToHardwareComponent(componentId, fileRecord.id, "image")
    if (!linked) {
      throw new Error("Failed to link file to hardware component")
    }

    return fileRecord.public_url
  } catch (error) {
    console.error("Error uploading hardware component image:", error)
    throw error
  }
}

/**
 * Upload a 3D model for a hardware component (admin only)
 */
export async function uploadHardwareComponentModel(file: File, componentId: string): Promise<string | null> {
  try {
    const isAdmin = await hasRole("admin")
    if (!isAdmin) {
      throw new Error("Only administrators can upload hardware component models")
    }

    // Validate file type
    const validExtensions = ["glb", "gltf", "obj", "stl", "fbx"]
    const fileExtension = file.name.split(".").pop()?.toLowerCase()

    if (!fileExtension || !validExtensions.includes(fileExtension)) {
      throw new Error("Please select a valid 3D model file (.glb, .gltf, .obj, .stl, .fbx)")
    }

    // Validate file size (max 50MB)
    if (file.size > 50 * 1024 * 1024) {
      throw new Error("3D model file size must be less than 50MB")
    }

    // Generate unique file path
    const fileName = `${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExtension}`
    const filePath = `hardware-models/${componentId}/${fileName}`

    // Upload file using our custom storage service
    const fileRecord = await uploadFile(file, "hardware-models", filePath)
    if (!fileRecord) {
      throw new Error("Failed to upload file")
    }

    // Link file to hardware component
    const linked = await linkFileToHardwareComponent(componentId, fileRecord.id, "model")
    if (!linked) {
      throw new Error("Failed to link file to hardware component")
    }

    return fileRecord.public_url
  } catch (error) {
    console.error("Error uploading hardware component model:", error)
    throw error
  }
}

/**
 * Update an existing hardware component (admin only)
 */
export async function updateHardwareComponent(
  id: string,
  updates: Partial<HardwareComponentInput>,
): Promise<HardwareComponent | null> {
  try {
    const isAdmin = await hasRole("admin")
    if (!isAdmin) {
      throw new Error("Only administrators can update hardware components")
    }

    const supabase = getSupabaseClient()

    const { data, error } = await supabase
      .from("hardware_components")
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

    // Get the updated component with files
    return await getHardwareComponentById(id)
  } catch (error) {
    console.error(`Error updating hardware component with ID ${id}:`, error)
    return null
  }
}

/**
 * Update inventory count for a hardware component (admin or operator)
 */
export async function updateInventory(id: string, count: number): Promise<boolean> {
  try {
    const isAdmin = await hasRole("admin")
    const isOperator = await hasRole("operator")

    if (!isAdmin && !isOperator) {
      throw new Error("Only administrators or operators can update inventory")
    }

    const supabase = getSupabaseClient()

    const { error } = await supabase
      .from("hardware_components")
      .update({
        inventory_count: count,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)

    if (error) {
      throw error
    }

    return true
  } catch (error) {
    console.error(`Error updating inventory for hardware component with ID ${id}:`, error)
    return false
  }
}

/**
 * Toggle the active status of a hardware component (admin only)
 */
export async function toggleHardwareComponentStatus(id: string, active: boolean): Promise<boolean> {
  try {
    const isAdmin = await hasRole("admin")
    if (!isAdmin) {
      throw new Error("Only administrators can update hardware component status")
    }

    const supabase = getSupabaseClient()

    const { error } = await supabase
      .from("hardware_components")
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
    console.error(`Error toggling hardware component status for ID ${id}:`, error)
    return false
  }
}

/**
 * Delete a hardware component (admin only)
 */
export async function deleteHardwareComponent(id: string): Promise<boolean> {
  try {
    const isAdmin = await hasRole("admin")
    if (!isAdmin) {
      throw new Error("Only administrators can delete hardware components")
    }

    const supabase = getSupabaseClient()

    const { error } = await supabase.from("hardware_components").delete().eq("id", id)

    if (error) {
      throw error
    }

    return true
  } catch (error) {
    console.error(`Error deleting hardware component with ID ${id}:`, error)
    return false
  }
}
