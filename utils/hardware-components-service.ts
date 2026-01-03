import { createClient } from "@/lib/supabase"

let supabase: ReturnType<typeof createClient> | null = null

function getSupabase() {
  if (!supabase) {
    supabase = createClient()
  }
  return supabase
}

export function parseJSONValue<T>(value: unknown): T | undefined {
  if (value == null) return undefined

  if (typeof value === "string") {
    try {
      return JSON.parse(value) as T
    } catch (error) {
      console.warn("[hardware] Failed to parse JSON field", error)
      return undefined
    }
  }

  return value as T
}

const normalizeHardwareComponent = (component: any): HardwareComponent => {
  const dimensions = parseJSONValue<HardwareComponent["dimensions"]>(component.dimensions)
  const boundingBox = parseJSONValue<HardwareComponent["bounding_box"]>(component.bounding_box)
  const specifications = parseJSONValue<HardwareComponent["specifications"]>(component.specifications)
  const availableColors = parseJSONValue<string[]>(component.available_colors)
  const heightVariants = parseJSONValue<number[]>(component.height_variants)
  const technicalSpecs = parseJSONValue<Record<string, any>>(component.technical_specs)

  return {
    ...component,
    manufacturer: component.manufacturer ?? "",
    currency: component.currency ?? "EUR",
    color: component.color ?? "",
    images: Array.isArray(component.images) ? component.images : [],
    model_url: component.model_3d_url || null,
    bounding_box: boundingBox,
    dimensions,
    specifications,
    available_colors:
      availableColors || (Array.isArray(component.available_colors) ? component.available_colors : undefined),
    height_variants:
      heightVariants || (Array.isArray(component.height_variants) ? component.height_variants : undefined),
    technical_specs: technicalSpecs,
    scale_x: component.scale_x ?? undefined,
    scale_y: component.scale_y ?? undefined,
    scale_z: component.scale_z ?? undefined,
  }
}

export interface HardwareComponent {
  id: string
  name: string
  description?: string
  hardware_category: string
  manufacturer: string
  brand?: string
  model_number?: string
  price: number
  currency: string
  stock_quantity: number
  dimensions?: {
    width?: number
    height?: number
    depth?: number
    diameter?: number
    flange_size?: number
    thread_pitch?: number
    adjustment_range?: number
  }
  weight?: number
  material?: string
  finish?: string
  specifications?: any
  color: string
  adjustment_range?: number
  available_colors?: string[]
  height_variants?: number[]
  technical_specs?: Record<string, any>
  installation_notes?: string
  compatibility_notes?: string
  product_url?: string
  images: Array<{
    id: string
    url: string
    alt_text?: string
    is_primary: boolean
  }>
  model_url?: string
  model_format?: string
  default_scale?: number
  scale_x?: number
  scale_y?: number
  scale_z?: number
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
  manufacturer: string
  brand?: string
  model_number?: string
  price: number
  currency: string
  stock_quantity: number
  dimensions?: {
    width?: number
    height?: number
    depth?: number
    diameter?: number
    flange_size?: number
    thread_pitch?: number
    adjustment_range?: number
  }
  weight?: number
  material?: string
  finish?: string
  specifications?: any
  color: string
  adjustment_range?: number
  available_colors?: string[]
  height_variants?: number[]
  technical_specs?: Record<string, any>
  installation_notes?: string
  compatibility_notes?: string
  model_url?: string
  model_format?: string
  default_scale?: number
  bounding_box?: {
    width: number
    height: number
    depth: number
  }
  image_url?: string
  product_url?: string
  is_active?: boolean
  scale_x?: number
  scale_y?: number
  scale_z?: number
}

export async function getAllHardwareComponents(includeInactive = false): Promise<HardwareComponent[]> {
  try {
    const client = getSupabase()
    let query = client.from("hardware_components").select("*").order("name", { ascending: true })

    if (!includeInactive) {
      query = query.eq("is_active", true)
    }

    const { data, error } = await query

    if (error) {
      console.error("[v0] getAllHardwareComponents error:", error)
      throw error
    }

    console.log("[v0] getAllHardwareComponents raw data count:", data?.length || 0)

    const normalized = data?.map((component: any) => normalizeHardwareComponent(component)) || []

    return normalized.sort((a, b) => {
      const aIsKitchen = a.name.toLowerCase().includes("kitchen")
      const bIsKitchen = b.name.toLowerCase().includes("kitchen")

      // Kitchen legs come first
      if (aIsKitchen && !bIsKitchen) return -1
      if (!aIsKitchen && bIsKitchen) return 1

      // Otherwise maintain alphabetical order
      return a.name.localeCompare(b.name)
    })
  } catch (error) {
    console.error("[v0] Error fetching hardware components:", error)
    return []
  }
}

export async function getHardwareComponents(includeInactive = false): Promise<HardwareComponent[]> {
  return getAllHardwareComponents(includeInactive)
}

export async function getHardwareComponentsByType(type: string): Promise<HardwareComponent[]> {
  try {
    const client = getSupabase()
    const { data, error } = await client
      .from("hardware_components")
      .select("*")
      .eq("hardware_category", type)
      .eq("is_active", true)
      .order("name", { ascending: true })

    if (error) {
      console.error("[v0] getHardwareComponentsByType error:", error)
      throw error
    }

    const normalized = data?.map((component: any) => normalizeHardwareComponent(component)) || []

    const sorted = normalized.sort((a, b) => {
      const aIsKitchen = a.name.toLowerCase().includes("kitchen")
      const bIsKitchen = b.name.toLowerCase().includes("kitchen")

      // Kitchen legs come first
      if (aIsKitchen && !bIsKitchen) return -1
      if (!aIsKitchen && bIsKitchen) return 1

      // Otherwise maintain alphabetical order
      return a.name.localeCompare(b.name)
    })

    if (sorted.length === 0 && type === "leg") {
      return getFallbackLegComponents()
    }

    return sorted
  } catch (error) {
    console.error("Error fetching hardware components by type:", error)

    if (type === "leg") {
      return getFallbackLegComponents()
    }

    return []
  }
}

function getFallbackLegComponents(): HardwareComponent[] {
  const availableLegModels = [
    {
      id: "kitchen-leg-60",
      name: "Kitchen Leg 60mm",
      description: "Compact kitchen leg for low toe-kick applications",
      hardware_category: "leg",
      manufacturer: "Standard",
      price: 15.99,
      currency: "EUR",
      stock_quantity: 100,
      dimensions: { height: 60, width: 40, depth: 40 },
      material: "Steel",
      finish: "Powder coated",
      color: "Black",
      model_3d_url: "/models/kitchen leg 60.glb",
      is_active: true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      images: [],
    },
    {
      id: "kitchen-leg-100",
      name: "Kitchen Leg 100mm",
      description: "Standard kitchen cabinet leg height",
      hardware_category: "leg",
      manufacturer: "Standard",
      price: 18.99,
      currency: "EUR",
      stock_quantity: 100,
      dimensions: { height: 100, width: 40, depth: 40 },
      material: "Steel",
      finish: "Powder coated",
      color: "Black",
      model_3d_url: "/models/kitchen leg 100.glb",
      is_active: true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      images: [],
    },
    {
      id: "kitchen-leg-120",
      name: "Kitchen Leg 120mm",
      description: "Extra clearance for uneven floors or taller toe kicks",
      hardware_category: "leg",
      manufacturer: "Standard",
      price: 21.99,
      currency: "EUR",
      stock_quantity: 100,
      dimensions: { height: 120, width: 40, depth: 40 },
      material: "Steel",
      finish: "Powder coated",
      color: "Black",
      model_3d_url: "/models/kitchen leg 120.glb",
      is_active: true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      images: [],
    },
    {
      id: "round-leg-100",
      name: "Round Leg 100mm",
      description: "Round profile leg for modern cabinetry",
      hardware_category: "leg",
      manufacturer: "Standard",
      price: 22.99,
      currency: "EUR",
      stock_quantity: 100,
      dimensions: { height: 100, width: 30, depth: 30 },
      material: "Steel",
      finish: "Powder coated",
      color: "Black",
      model_3d_url: "/models/round leg 100.glb",
      is_active: true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      images: [],
    },
    {
      id: "square-leg-100",
      name: "Square Leg 100mm",
      description: "Square-profile leg with architectural lines",
      hardware_category: "leg",
      manufacturer: "Standard",
      price: 24.99,
      currency: "EUR",
      stock_quantity: 100,
      dimensions: { height: 100, width: 35, depth: 35 },
      material: "Steel",
      finish: "Powder coated",
      color: "Black",
      model_3d_url: "/models/square leg 100.glb",
      is_active: true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      images: [],
    },
    {
      id: "rolling-wheel-48",
      name: "Rolling Wheel Ø48mm",
      description: "Locking caster for mobile cabinetry",
      hardware_category: "leg",
      manufacturer: "Standard",
      price: 35.99,
      currency: "EUR",
      stock_quantity: 100,
      dimensions: { height: 70, width: 48, depth: 48 },
      material: "Steel",
      finish: "Powder coated",
      color: "Black",
      model_3d_url: "/models/rolling wheel diameter 48.glb",
      is_active: true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      images: [],
    },
  ]

  return availableLegModels.map((component: any) => normalizeHardwareComponent(component))
}

export async function getHardwareComponentById(id: string): Promise<HardwareComponent | null> {
  try {
    const client = getSupabase()
    const { data, error } = await client.from("hardware_components").select("*").eq("id", id).single()

    if (error) {
      throw error
    }

    return normalizeHardwareComponent(data)
  } catch (error) {
    console.error("Error fetching hardware component:", error)

    const fallbackComponents = getFallbackLegComponents()
    const fallbackComponent = fallbackComponents.find((comp) => comp.id === id)

    if (fallbackComponent) {
      return fallbackComponent
    }

    return null
  }
}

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
      scale_x: input.scale_x,
      scale_y: input.scale_y,
      scale_z: input.scale_z,
    }

    const client = getSupabase()
    const { data, error } = await client.from("hardware_components").insert(insertData).select().single()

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
      scale_x: data.scale_x,
      scale_y: data.scale_y,
      scale_z: data.scale_z,
    }
  } catch (error) {
    console.error("Error creating hardware component:", error)
    return null
  }
}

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

    if (input.scale_x !== undefined) {
      updateData.scale_x = input.scale_x
    }

    if (input.scale_y !== undefined) {
      updateData.scale_y = input.scale_y
    }

    if (input.scale_z !== undefined) {
      updateData.scale_z = input.scale_z
    }

    const client = getSupabase()
    const { data, error } = await client.from("hardware_components").update(updateData).eq("id", id).select().single()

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
      scale_x: data.scale_x,
      scale_y: data.scale_y,
      scale_z: data.scale_z,
    }
  } catch (error) {
    console.error("Error updating hardware component:", error)
    return null
  }
}

export async function updateInventory(id: string, inventoryCount: number): Promise<boolean> {
  try {
    const client = getSupabase()
    const { error } = await client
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

export async function toggleHardwareComponentStatus(id: string): Promise<boolean> {
  try {
    const client = getSupabase()
    const { data: current, error: fetchError } = await client
      .from("hardware_components")
      .select("is_active")
      .eq("id", id)
      .single()

    if (fetchError) {
      throw fetchError
    }

    const { error: updateError } = await client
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

export async function deleteHardwareComponent(id: string): Promise<boolean> {
  try {
    const client = getSupabase()
    const { error } = await client.from("hardware_components").delete().eq("id", id)

    if (error) {
      throw error
    }

    return true
  } catch (error) {
    console.error("Error deleting hardware component:", error)
    return false
  }
}

export async function deleteAllHardwareComponents(): Promise<boolean> {
  try {
    const client = getSupabase()
    const { error } = await client
      .from("hardware_components")
      .delete()
      .neq("id", "00000000-0000-0000-0000-000000000000")

    if (error) {
      throw error
    }

    return true
  } catch (error) {
    console.error("Error deleting all hardware components:", error)
    return false
  }
}

export async function uploadHardwareComponentImage(componentId: string, file: File): Promise<string | null> {
  try {
    const fileExt = file.name.split(".").pop()
    const fileName = `${componentId}-${Date.now()}.${fileExt}`
    const filePath = `hardware-components/${fileName}`

    console.log("[v0] Uploading image to hardware-images bucket:", filePath)

    const client = getSupabase()
    const { data, error } = await client.storage.from("hardware-images").upload(filePath, file, {
      cacheControl: "3600",
      upsert: true, // Allow overwriting existing files
    })

    if (error) {
      console.error("[v0] Error uploading hardware component image:", error)
      if (error.message.includes("Bucket not found") || error.message.includes("not found")) {
        throw new Error("Storage bucket 'hardware-images' not found. Please create it in Supabase dashboard.")
      }
      if (error.message.includes("Policy") || error.message.includes("permission")) {
        throw new Error("Storage permission denied. Please check bucket RLS policies in Supabase dashboard.")
      }
      throw new Error(`Upload failed: ${error.message}`)
    }

    const {
      data: { publicUrl },
    } = client.storage.from("hardware-images").getPublicUrl(filePath)

    console.log("[v0] Image uploaded successfully:", publicUrl)

    const { error: updateError } = await client
      .from("hardware_components")
      .update({
        image_url: publicUrl,
        updated_at: new Date().toISOString(),
      })
      .eq("id", componentId)

    if (updateError) {
      console.error("[v0] Error saving image URL to database:", updateError)
    }

    return publicUrl
  } catch (error) {
    console.error("[v0] Error uploading hardware component image:", error)
    throw error // Re-throw to let caller handle it
  }
}

export async function uploadHardwareComponentModel(componentId: string, file: File): Promise<string | null> {
  try {
    const fileExt = file.name.split(".").pop()
    const fileName = `${componentId}-model-${Date.now()}.${fileExt}`
    const filePath = `hardware-models/${fileName}`

    console.log("[v0] Uploading model to hardware-models bucket:", filePath)

    const client = getSupabase()
    const { data, error } = await client.storage.from("hardware-models").upload(filePath, file, {
      cacheControl: "3600",
      upsert: true, // Allow overwriting existing files
    })

    if (error) {
      console.error("[v0] Error uploading hardware component model:", error)
      if (error.message.includes("Bucket not found") || error.message.includes("not found")) {
        throw new Error("Storage bucket 'hardware-models' not found. Please create it in Supabase dashboard.")
      }
      if (error.message.includes("Policy") || error.message.includes("permission")) {
        throw new Error("Storage permission denied. Please check bucket RLS policies in Supabase dashboard.")
      }
      throw new Error(`Upload failed: ${error.message}`)
    }

    const {
      data: { publicUrl },
    } = client.storage.from("hardware-models").getPublicUrl(filePath)

    console.log("[v0] Model uploaded successfully:", publicUrl)

    const { error: updateError } = await client
      .from("hardware_components")
      .update({
        model_3d_url: publicUrl,
        updated_at: new Date().toISOString(),
      })
      .eq("id", componentId)

    if (updateError) {
      console.error("[v0] Error saving model URL to database:", updateError)
    }

    return publicUrl
  } catch (error) {
    console.error("[v0] Error uploading hardware component model:", error)
    throw error // Re-throw to let caller handle it
  }
}
