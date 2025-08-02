import { getSupabaseClient } from "@/utils/supabase-client"

export interface HardwareComponent {
  id: string
  name: string
  description?: string
  type: string
  manufacturer?: string
  model_number?: string
  price: number
  inventory_count: number
  min_stock_level: number
  dimensions?: {
    width?: number
    height?: number
    depth?: number
    diameter?: number
  }
  weight?: number
  material?: string
  finish?: string
  color?: string
  installation_notes?: string
  compatibility_notes?: string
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
  datasheet_url?: string
  wait_time_days: number
  active: boolean
  created_at: string
  updated_at: string
}

/**
 * Get all hardware components
 */
export async function getAllHardwareComponents(includeInactive = false): Promise<HardwareComponent[]> {
  try {
    const supabase = getSupabaseClient()

    let query = supabase.from("hardware_components").select("*").order("name", { ascending: true })

    if (!includeInactive) {
      query = query.eq("active", true)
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
      })) || []
    )
  } catch (error) {
    console.error("Error fetching hardware components:", error)
    return []
  }
}

/**
 * Get hardware components by category
 */
export async function getHardwareComponentsByCategory(category: string): Promise<HardwareComponent[]> {
  try {
    const supabase = getSupabaseClient()

    const { data, error } = await supabase
      .from("hardware_components")
      .select("*")
      .eq("type", category)
      .eq("active", true)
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
      })) || []
    )
  } catch (error) {
    console.error("Error fetching hardware components by category:", error)
    return []
  }
}

/**
 * Get a single hardware component by ID
 */
export async function getHardwareComponent(id: string): Promise<HardwareComponent | null> {
  try {
    const supabase = getSupabaseClient()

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
    }
  } catch (error) {
    console.error("Error fetching hardware component:", error)
    return null
  }
}

/**
 * Search hardware components
 */
export async function searchHardwareComponents(query: string): Promise<HardwareComponent[]> {
  try {
    const supabase = getSupabaseClient()

    const { data, error } = await supabase
      .from("hardware_components")
      .select("*")
      .or(`name.ilike.%${query}%,description.ilike.%${query}%,manufacturer.ilike.%${query}%`)
      .eq("active", true)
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
      })) || []
    )
  } catch (error) {
    console.error("Error searching hardware components:", error)
    return []
  }
}

/**
 * Get hardware components with 3D models
 */
export async function getHardwareComponentsWith3D(): Promise<HardwareComponent[]> {
  try {
    const supabase = getSupabaseClient()

    const { data, error } = await supabase
      .from("hardware_components")
      .select("*")
      .not("model_3d_url", "is", null)
      .eq("active", true)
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
      })) || []
    )
  } catch (error) {
    console.error("Error fetching 3D hardware components:", error)
    return []
  }
}

/**
 * Update inventory count for a hardware component
 */
export async function updateInventory(componentId: string, newCount: number): Promise<void> {
  try {
    const supabase = getSupabaseClient()

    const { error } = await supabase
      .from("hardware_components")
      .update({
        inventory_count: newCount,
        updated_at: new Date().toISOString(),
      })
      .eq("id", componentId)

    if (error) {
      throw error
    }
  } catch (error) {
    console.error("Error updating inventory:", error)
    throw error
  }
}
