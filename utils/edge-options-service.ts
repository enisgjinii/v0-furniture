import { getSupabaseClient } from "@/utils/supabase-client"
import { hasRole } from "@/utils/role-utils"

export interface EdgeOption {
  id: string
  name: string
  description?: string
  price_per_meter: number
  active: boolean
  created_at: string
  updated_at: string
  created_by?: string
}

export interface EdgeOptionInput {
  name: string
  description?: string
  price_per_meter: number
  active?: boolean
}

// Mock data to use when database access fails
const MOCK_EDGE_OPTIONS: EdgeOption[] = [
  {
    id: "mock-1",
    name: "PVC Edge Banding",
    description: "Standard PVC edge banding",
    price_per_meter: 2.5,
    active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: "mock-2",
    name: "Wood Veneer Edge",
    description: "Real wood veneer edge banding",
    price_per_meter: 5.0,
    active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: "mock-3",
    name: "ABS Edge Banding",
    description: "High-quality ABS edge banding",
    price_per_meter: 3.75,
    active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
]

/**
 * Get all edge options
 */
export async function getAllEdgeOptions(): Promise<EdgeOption[]> {
  try {
    console.log("🔍 Fetching all edge options from database...")
    const supabase = getSupabaseClient()

    // First check if edge_options table exists
    try {
      const { data: tableCheck, error: tableError } = await supabase.from("edge_options").select("count").limit(1)

      if (tableError) {
        // Check if this is the infinite recursion error
        if (tableError.message && tableError.message.includes("infinite recursion")) {
          console.error("❌ Edge options table not accessible due to RLS policy infinite recursion")
          console.warn("⚠️ Using mock edge options data. To fix this issue, run the fix-rls-policies.sql script")
          return MOCK_EDGE_OPTIONS
        }

        console.error("❌ Edge options table not accessible:", tableError)
        // Return mock data for now
        return MOCK_EDGE_OPTIONS
      }
    } catch (checkError: any) {
      // Handle any other errors during the check
      console.error("❌ Error checking edge_options table:", checkError)
      return MOCK_EDGE_OPTIONS
    }

    // If we get here, the table exists and is accessible
    try {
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
    } catch (fetchError: any) {
      console.error("❌ Error in edge options fetch:", fetchError)
      return MOCK_EDGE_OPTIONS
    }
  } catch (error: any) {
    console.error("❌ Error in getAllEdgeOptions:", error)
    // Return mock data instead of throwing to prevent dashboard crash
    return MOCK_EDGE_OPTIONS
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
export async function createEdgeOption(edgeOption: EdgeOptionInput): Promise<EdgeOption | null> {
  try {
    // Verify the user has admin rights
    const isAdmin = await hasRole("admin")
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

    const edgeOptionToInsert = {
      ...edgeOption,
      active: edgeOption.active !== false,
      created_by: session.user.id,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }

    const { data, error } = await supabase.from("edge_options").insert([edgeOptionToInsert]).select().single()

    if (error) {
      throw error
    }

    return data
  } catch (error) {
    console.error("Error creating edge option:", error)
    return null
  }
}

/**
 * Update an existing edge option (admin only)
 */
export async function updateEdgeOption(id: string, updates: Partial<EdgeOptionInput>): Promise<EdgeOption | null> {
  try {
    // Verify the user has admin rights
    const isAdmin = await hasRole("admin")
    if (!isAdmin) {
      throw new Error("Only administrators can update edge options")
    }

    const supabase = getSupabaseClient()

    const { data, error } = await supabase
      .from("edge_options")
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

/**
 * Upload an image for an edge option (admin only)
 */
export async function uploadEdgeOptionImage(file: File, optionId: string): Promise<string | null> {
  try {
    // Verify the user has admin rights
    const isAdmin = await hasRole("admin")
    if (!isAdmin) {
      throw new Error("Only administrators can upload edge option images")
    }

    const supabase = getSupabaseClient()

    // Generate a unique file path
    const filePath = `edge-options/${optionId}/${Date.now()}-${file.name}`

    // Upload the file to storage
    const { data, error } = await supabase.storage.from("product-images").upload(filePath, file, {
      upsert: false,
      contentType: file.type,
    })

    if (error) {
      throw error
    }

    // Get public URL
    const {
      data: { publicUrl },
    } = supabase.storage.from("product-images").getPublicUrl(data.path)

    return publicUrl
  } catch (error) {
    console.error("Error uploading edge option image:", error)
    return null
  }
}
