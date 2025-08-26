import { createClient } from "@/lib/supabase"

const supabase = createClient()

export interface HardwareComponent {
  id: string
  name: string
  description?: string
  hardware_category: string
  brand?: string
  model_number?: string
  price: number
  stock_quantity: number
  dimensions?: {
    width?: number
    height?: number
    depth?: number
    diameter?: number
  }
  weight?: number
  material?: string
  finish?: string
  specifications?: any // Using existing specifications JSONB field for additional data
  images: Array<{
    id: string
    url: string
    alt_text?: string
    is_primary: boolean
  }>
  model_url?: string
  model_format?: string
  default_scale?: number
  bounding_box?: {
    width: number
    height: number
    depth: number
  }
  image_url?: string
  model_3d_url?: string
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface HardwareComponentInput {
  name: string
  description?: string
  hardware_category: string
  brand?: string
  model_number?: string
  price: number
  stock_quantity: number
  dimensions?: {
    width?: number
    height?: number
    depth?: number
    diameter?: number
  }
  weight?: number
  material?: string
  finish?: string
  specifications?: any
  model_url?: string
  model_format?: string
  default_scale?: number
  bounding_box?: {
    width: number
    height: number
    depth: number
  }
  image_url?: string
  is_active?: boolean
}

/**
 * Get all hardware components
 */
export async function getAllHardwareComponents(includeInactive = false): Promise<HardwareComponent[]> {
  try {
    let query = supabase.from("hardware_components").select("*").order("name", { ascending: true })

    if (!includeInactive) {
      query = query.eq("is_active", true)
    }

    const { data, error } = await query

    if (error) {
      throw error
    }

    return (
      data?.map((component) => ({
        ...component,
        images: [], // Empty array for now since hardware_images table doesn't exist
        model_url: component.model_3d_url || null,
        bounding_box: component.bounding_box
          ? typeof component.bounding_box === "string"
            ? JSON.parse(component.bounding_box)
            : component.bounding_box
          : undefined,
        dimensions: component.dimensions
          ? typeof component.dimensions === "string"
            ? JSON.parse(component.dimensions)
            : component.dimensions
          : undefined,
        specifications: component.specifications
          ? typeof component.specifications === "string"
            ? JSON.parse(component.specifications)
            : component.specifications
          : undefined,
      })) || []
    )
  } catch (error) {
    console.error("Error fetching hardware components:", error)
    return []
  }
}

/**
 * Get hardware components (alias for getAllHardwareComponents)
 */
export async function getHardwareComponents(includeInactive = false): Promise<HardwareComponent[]> {
  return getAllHardwareComponents(includeInactive)
}

/**
 * Get hardware components by type
 */
export async function getHardwareComponentsByType(type: string): Promise<HardwareComponent[]> {
  try {
    const { data, error } = await supabase
      .from("hardware_components")
      .select("*")
      .eq("hardware_category", type)
      .eq("is_active", true)
      .order("name", { ascending: true })

    if (error) {
      throw error
    }

    return (
      data?.map((component) => ({
        ...component,
        images: [], // Empty array for now since hardware_images table doesn't exist
        model_url: component.model_3d_url || null,
        bounding_box: component.bounding_box
          ? typeof component.bounding_box === "string"
            ? JSON.parse(component.bounding_box)
            : component.bounding_box
          : undefined,
        dimensions: component.dimensions
          ? typeof component.dimensions === "string"
            ? JSON.parse(component.dimensions)
            : component.dimensions
          : undefined,
        specifications: component.specifications
          ? typeof component.specifications === "string"
            ? JSON.parse(component.specifications)
            : component.specifications
          : undefined,
      })) || []
    )
  } catch (error) {
    console.error("Error fetching hardware components by type:", error)
    return []
  }
}

/**
 * Get a single hardware component by ID
 */
export async function getHardwareComponentById(id: string): Promise<HardwareComponent | null> {
  try {
    const { data, error } = await supabase.from("hardware_components").select("*").eq("id", id).single()

    if (error) {
      throw error
    }

    return {
      ...data,
      images: [], // Empty array for now since hardware_images table doesn't exist
      model_url: data.model_3d_url || null,
      bounding_box: data.bounding_box
        ? typeof data.bounding_box === "string"
          ? JSON.parse(data.bounding_box)
          : data.bounding_box
        : undefined,
      dimensions: data.dimensions
        ? typeof data.dimensions === "string"
          ? JSON.parse(data.dimensions)
          : data.dimensions
        : undefined,
      specifications: data.specifications
        ? typeof data.specifications === "string"
          ? JSON.parse(data.specifications)
          : data.specifications
        : undefined,
    }
  } catch (error) {
    console.error("Error fetching hardware component:", error)
    return null
  }
}

/**
 * Create a new hardware component
 */
export async function createHardwareComponent(input: HardwareComponentInput): Promise<HardwareComponent | null> {
  try {
    const insertData = {
      name: input.name,
      description: input.description,
      hardware_category: input.hardware_category,
      brand: input.brand,
      model_number: input.model_number,
      price: input.price,
      stock_quantity: input.stock_quantity,
      weight: input.weight,
      material: input.material,
      finish: input.finish,
      model_format: input.model_format,
      default_scale: input.default_scale,
      image_url: input.image_url,
      model_3d_url: input.model_url,
      dimensions: input.dimensions ? JSON.stringify(input.dimensions) : null,
      bounding_box: input.bounding_box ? JSON.stringify(input.bounding_box) : null,
      specifications: input.specifications ? JSON.stringify(input.specifications) : null,
      is_active: input.is_active !== undefined ? input.is_active : true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }

    const { data, error } = await supabase.from("hardware_components").insert(insertData).select().single()

    if (error) {
      throw error
    }

    return {
      ...data,
      images: [],
      model_url: data.model_3d_url || null,
      bounding_box: data.bounding_box
        ? typeof data.bounding_box === "string"
          ? JSON.parse(data.bounding_box)
          : data.bounding_box
        : undefined,
      dimensions: data.dimensions
        ? typeof data.dimensions === "string"
          ? JSON.parse(data.dimensions)
          : data.dimensions
        : undefined,
      specifications: data.specifications
        ? typeof data.specifications === "string"
          ? JSON.parse(data.specifications)
          : data.specifications
        : undefined,
    }
  } catch (error) {
    console.error("Error creating hardware component:", error)
    return null
  }
}

/**
 * Update a hardware component
 */
export async function updateHardwareComponent(
  id: string,
  input: Partial<HardwareComponentInput>,
): Promise<HardwareComponent | null> {
  try {
    const updateData: any = {
      ...input,
      updated_at: new Date().toISOString(),
    }

    if (input.model_url !== undefined) {
      updateData.model_3d_url = input.model_url
    }

    if (input.dimensions !== undefined) {
      updateData.dimensions = input.dimensions ? JSON.stringify(input.dimensions) : null
    }

    if (input.bounding_box !== undefined) {
      updateData.bounding_box = input.bounding_box ? JSON.stringify(input.bounding_box) : null
    }

    if (input.specifications !== undefined) {
      updateData.specifications = input.specifications ? JSON.stringify(input.specifications) : null
    }

    const { data, error } = await supabase.from("hardware_components").update(updateData).eq("id", id).select().single()

    if (error) {
      throw error
    }

    return {
      ...data,
      images: [],
      model_url: data.model_3d_url || null,
      bounding_box: data.bounding_box
        ? typeof data.bounding_box === "string"
          ? JSON.parse(data.bounding_box)
          : data.bounding_box
        : undefined,
      dimensions: data.dimensions
        ? typeof data.dimensions === "string"
          ? JSON.parse(data.dimensions)
          : data.dimensions
        : undefined,
      specifications: data.specifications
        ? typeof data.specifications === "string"
          ? JSON.parse(data.specifications)
          : data.specifications
        : undefined,
    }
  } catch (error) {
    console.error("Error updating hardware component:", error)
    return null
  }
}

/**
 * Update inventory count for a hardware component
 */
export async function updateInventory(id: string, inventoryCount: number): Promise<boolean> {
  try {
    const { error } = await supabase
      .from("hardware_components")
      .update({
        stock_quantity: inventoryCount,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)

    if (error) {
      throw error
    }

    return true
  } catch (error) {
    console.error("Error updating inventory:", error)
    return false
  }
}

/**
 * Toggle hardware component active status
 */
export async function toggleHardwareComponentStatus(id: string): Promise<boolean> {
  try {
    // First get the current status
    const { data: current, error: fetchError } = await supabase
      .from("hardware_components")
      .select("is_active")
      .eq("id", id)
      .single()

    if (fetchError) {
      throw fetchError
    }

    // Toggle the status
    const { error: updateError } = await supabase
      .from("hardware_components")
      .update({
        is_active: !current.is_active,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)

    if (updateError) {
      throw updateError
    }

    return !current.is_active
  } catch (error) {
    console.error("Error toggling hardware component status:", error)
    return false
  }
}

/**
 * Delete a hardware component
 */
export async function deleteHardwareComponent(id: string): Promise<boolean> {
  try {
    const { error } = await supabase.from("hardware_components").delete().eq("id", id)

    if (error) {
      throw error
    }

    return true
  } catch (error) {
    console.error("Error deleting hardware component:", error)
    return false
  }
}

/**
 * Delete all hardware components
 */
export async function deleteAllHardwareComponents(): Promise<boolean> {
  try {
    const { error } = await supabase
      .from("hardware_components")
      .delete()
      .neq("id", "00000000-0000-0000-0000-000000000000") // Delete all rows

    if (error) {
      throw error
    }

    return true
  } catch (error) {
    console.error("Error deleting all hardware components:", error)
    return false
  }
}

/**
 * Upload hardware component image
 */
export async function uploadHardwareComponentImage(componentId: string, file: File): Promise<string | null> {
  try {
    const fileExt = file.name.split(".").pop()
    const fileName = `${componentId}-${Date.now()}.${fileExt}`
    const filePath = `hardware-components/${fileName}`

    const { data, error } = await supabase.storage.from("hardware-images").upload(filePath, file)

    if (error) {
      console.error("Error uploading hardware component image:", error)
      return null
    }

    const {
      data: { publicUrl },
    } = supabase.storage.from("hardware-images").getPublicUrl(filePath)

    return publicUrl
  } catch (error) {
    console.error("Error uploading hardware component image:", error)
    return null
  }
}

/**
 * Upload hardware component 3D model
 */
export async function uploadHardwareComponentModel(componentId: string, file: File): Promise<string | null> {
  try {
    const fileExt = file.name.split(".").pop()
    const fileName = `${componentId}-model-${Date.now()}.${fileExt}`
    const filePath = `hardware-models/${fileName}`

    const { data, error } = await supabase.storage.from("hardware-models").upload(filePath, file)

    if (error) {
      console.error("Error uploading hardware component model:", error)
      return null
    }

    const {
      data: { publicUrl },
    } = supabase.storage.from("hardware-models").getPublicUrl(filePath)

    return publicUrl
  } catch (error) {
    console.error("Error uploading hardware component model:", error)
    return null
  }
}
