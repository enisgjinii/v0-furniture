import { getSupabaseClient } from "./supabase-client"
import { hasRole } from "./role-utils"

export interface EdgeOption {
  id: string
  material_id?: string
  name: string
  description?: string
  material_type: string
  color: string
  finish?: string
  thickness: number
  price_per_meter: number
  active: boolean
  compatible_materials?: string[]
  created_at: string
  updated_at: string
  created_by?: string
}

export interface CreateEdgeOptionData {
  material_id?: string
  name: string
  description?: string
  material_type: string
  color: string
  finish?: string
  thickness: number
  price_per_meter: number
  active?: boolean
  compatible_materials?: string[]
}

// Mock data to use when database access fails
const MOCK_EDGE_OPTIONS: EdgeOption[] = [
  {
    id: "mock-1",
    material_id: "K680",
    name: "722T",
    description: "ABS edge banding for Stone Beige",
    material_type: "ABS",
    color: "Stone Beige",
    finish: "Matte",
    thickness: 1,
    price_per_meter: 2.5,
    active: true,
    compatible_materials: ["MDF", "Particleboard"],
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: "mock-2",
    name: "Wood Veneer Edge",
    description: "Real wood veneer edge banding",
    material_type: "Wood Veneer",
    color: "Natural Oak",
    thickness: 0.6,
    price_per_meter: 5.0,
    active: true,
    compatible_materials: ["Plywood", "Solid Wood"],
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: "mock-3",
    name: "PVC Edge Banding",
    description: "Standard PVC edge banding",
    material_type: "PVC",
    color: "White",
    thickness: 2,
    price_per_meter: 3.75,
    active: true,
    compatible_materials: ["MDF", "Melamine"],
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
]

/**
 * Get available materials from patterns table
 */
export async function getAvailableMaterials(): Promise<
  Array<{ id: string; name: string; material_id: string; category: string }>
> {
  try {
    console.log("🔍 Fetching available materials from patterns table...")
    const supabase = getSupabaseClient()

    const { data, error } = await supabase
      .from("patterns")
      .select("id, name, material_id, pattern_category")
      .eq("active", true)
      .order("name", { ascending: true })

    if (error) {
      console.error("❌ Error fetching materials:", error)
      return []
    }

    const materials = (data || []).map((pattern) => ({
      id: pattern.id,
      name: pattern.name,
      material_id: pattern.material_id || pattern.id,
      category: pattern.pattern_category || "Unknown",
    }))

    console.log(`✅ Found ${materials.length} materials`)
    return materials
  } catch (error) {
    console.error("❌ Error in getAvailableMaterials:", error)
    return []
  }
}

/**
 * Get all edge options
 */
export async function getAllEdgeOptions(): Promise<EdgeOption[]> {
  try {
    console.log("🔍 Fetching all edge options from database...")
    const supabase = getSupabaseClient()

    const { data, error } = await supabase
      .from("edge_options")
      .select("*")
      .eq("active", true)
      .order("name", { ascending: true })

    if (error) {
      console.error("❌ Error fetching edge options:", error)
      return MOCK_EDGE_OPTIONS
    }

    console.log(`✅ Found ${data?.length || 0} edge options`)
    return data || []
  } catch (error: any) {
    console.error("❌ Error in getAllEdgeOptions:", error)
    return MOCK_EDGE_OPTIONS
  }
}

/**
 * Get edge options by material ID
 */
export async function getEdgeOptionsByMaterialId(materialId: string): Promise<EdgeOption[]> {
  try {
    console.log(`🔍 Fetching edge options for material ID: ${materialId}`)
    const supabase = getSupabaseClient()

    const { data, error } = await supabase
      .from("edge_options")
      .select("*")
      .eq("material_id", materialId)
      .eq("active", true)
      .order("name", { ascending: true })

    if (error) {
      console.error("❌ Error fetching edge options by material ID:", error)
      return MOCK_EDGE_OPTIONS.filter((edge) => edge.material_id === materialId)
    }

    console.log(`✅ Found ${data?.length || 0} edge options for material ${materialId}`)
    return data || []
  } catch (error: any) {
    console.error("❌ Error in getEdgeOptionsByMaterialId:", error)
    return MOCK_EDGE_OPTIONS.filter((edge) => edge.material_id === materialId)
  }
}

/**
 * Get an edge option by ID
 */
export async function getEdgeOptionById(id: string): Promise<EdgeOption | null> {
  try {
    const supabase = getSupabaseClient()

    const { data, error } = await supabase.from("edge_options").select("*").eq("id", id).single()

    if (error) {
      if (error.code === "PGRST116") {
        return null // Not found
      }
      throw error
    }

    return data
  } catch (error) {
    console.error(`Error fetching edge option with ID ${id}:`, error)
    return null
  }
}

/**
 * Create a new edge option (admin only)
 */
export async function createEdgeOption(edgeOptionData: CreateEdgeOptionData): Promise<EdgeOption | null> {
  try {
    console.log("🚀 createEdgeOption: Starting edge option creation...")
    console.log("📝 createEdgeOption: Input data:", JSON.stringify(edgeOptionData, null, 2))

    // Verify the user has admin rights
    console.log("🔐 createEdgeOption: Checking admin role...")
    const isAdmin = await hasRole("admin")
    console.log("🔐 createEdgeOption: Current user is admin:", isAdmin)

    if (!isAdmin) {
      throw new Error("Only administrators can create edge options")
    }

    const supabase = getSupabaseClient()

    // Get the current user
    const {
      data: { session },
    } = await supabase.auth.getSession()
    if (!session) {
      throw new Error("User not authenticated")
    }

    // Prepare the data for insertion - map form fields to database fields
    const edgeOptionToInsert = {
      material_id: edgeOptionData.material_id || null,
      name: edgeOptionData.name,
      description: edgeOptionData.description || null,
      material_type: edgeOptionData.material_type, // Correct field name
      color: edgeOptionData.color, // Required field
      finish: edgeOptionData.finish || null,
      thickness: edgeOptionData.thickness,
      price_per_meter: edgeOptionData.price_per_meter,
      active: edgeOptionData.active !== false,
      compatible_materials: edgeOptionData.compatible_materials || [],
      created_by: session.user.id,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }

    console.log("📝 createEdgeOption: Data to insert:", JSON.stringify(edgeOptionToInsert, null, 2))

    const { data, error } = await supabase.from("edge_options").insert([edgeOptionToInsert]).select().single()

    if (error) {
      console.error("❌ createEdgeOption: Database error:", error)
      throw error
    }

    console.log("✅ createEdgeOption: Edge option created successfully:", data)
    return data
  } catch (error) {
    console.error("❌ createEdgeOption: Error creating edge option:", error)
    throw error
  }
}

/**
 * Update an existing edge option (admin only)
 */
export async function updateEdgeOption(id: string, updates: Partial<CreateEdgeOptionData>): Promise<EdgeOption | null> {
  try {
    // Verify the user has admin rights
    const isAdmin = await hasRole("admin")
    if (!isAdmin) {
      throw new Error("Only administrators can update edge options")
    }

    const supabase = getSupabaseClient()

    const updateData: any = {
      updated_at: new Date().toISOString(),
    }

    // Map updates to database fields
    if (updates.material_id !== undefined) updateData.material_id = updates.material_id
    if (updates.name !== undefined) updateData.name = updates.name
    if (updates.description !== undefined) updateData.description = updates.description
    if (updates.material_type !== undefined) updateData.material_type = updates.material_type
    if (updates.color !== undefined) updateData.color = updates.color
    if (updates.finish !== undefined) updateData.finish = updates.finish
    if (updates.thickness !== undefined) updateData.thickness = updates.thickness
    if (updates.price_per_meter !== undefined) updateData.price_per_meter = updates.price_per_meter
    if (updates.active !== undefined) updateData.active = updates.active
    if (updates.compatible_materials !== undefined) updateData.compatible_materials = updates.compatible_materials

    const { data, error } = await supabase.from("edge_options").update(updateData).eq("id", id).select().single()

    if (error) {
      throw error
    }

    return data
  } catch (error) {
    console.error(`Error updating edge option with ID ${id}:`, error)
    return null
  }
}

/**
 * Toggle the active status of an edge option (admin only)
 */
export async function toggleEdgeOptionStatus(id: string, active: boolean): Promise<boolean> {
  try {
    // Verify the user has admin rights
    const isAdmin = await hasRole("admin")
    if (!isAdmin) {
      throw new Error("Only administrators can update edge option status")
    }

    const supabase = getSupabaseClient()

    const { error } = await supabase
      .from("edge_options")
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
    console.error(`Error toggling edge option status for ID ${id}:`, error)
    return false
  }
}

/**
 * Delete an edge option (admin only)
 */
export async function deleteEdgeOption(id: string): Promise<boolean> {
  try {
    // Verify the user has admin rights
    const isAdmin = await hasRole("admin")
    if (!isAdmin) {
      throw new Error("Only administrators can delete edge options")
    }

    const supabase = getSupabaseClient()

    const { error } = await supabase.from("edge_options").delete().eq("id", id)

    if (error) {
      throw error
    }

    return true
  } catch (error) {
    console.error(`Error deleting edge option with ID ${id}:`, error)
    return false
  }
}
