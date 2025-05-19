import { getSupabaseClient } from "@/utils/supabase-client"
import { hasRole, hasPermission } from "@/utils/role-utils"

export interface EdgeOption {
  id: string;
  name: string;
  description?: string;
  price_per_meter: number;
  compatible_materials: string[];
  images: { url: string; alt?: string }[];
  thumbnail_url?: string;
  active: boolean;
  metadata?: Record<string, any>;
  created_at: string;
  updated_at: string;
  created_by: string;
}

export interface EdgeOptionInput {
  name: string;
  description?: string;
  price_per_meter: number;
  compatible_materials?: string[];
  images?: { url: string; alt?: string }[];
  thumbnail_url?: string;
  active?: boolean;
  metadata?: Record<string, any>;
}

/**
 * Get all edge options
 */
export async function getAllEdgeOptions(includeInactive = false): Promise<EdgeOption[]> {
  try {
    const supabase = getSupabaseClient()
    
    let query = supabase
      .from('edge_options')
      .select('*')
      .order('name')
    
    // Filter by active status if requested
    if (!includeInactive) {
      query = query.eq('active', true)
    }
    
    const { data, error } = await query
    
    if (error) {
      throw error
    }
    
    return data as EdgeOption[]
  } catch (error) {
    console.error("Error fetching edge options:", error)
    return []
  }
}

/**
 * Get an edge option by ID
 */
export async function getEdgeOptionById(id: string): Promise<EdgeOption | null> {
  try {
    const supabase = getSupabaseClient()
    
    const { data, error } = await supabase
      .from('edge_options')
      .select('*')
      .eq('id', id)
      .single()
    
    if (error) {
      throw error
    }
    
    return data as EdgeOption
  } catch (error) {
    console.error(`Error fetching edge option with ID ${id}:`, error)
    return null
  }
}

/**
 * Get edge options compatible with a specific material type
 */
export async function getCompatibleEdgeOptions(materialType: string, includeInactive = false): Promise<EdgeOption[]> {
  try {
    const supabase = getSupabaseClient()
    
    let query = supabase
      .from('edge_options')
      .select('*')
      .contains('compatible_materials', [materialType])
      .order('name')
    
    // Filter by active status if requested
    if (!includeInactive) {
      query = query.eq('active', true)
    }
    
    const { data, error } = await query
    
    if (error) {
      throw error
    }
    
    return data as EdgeOption[]
  } catch (error) {
    console.error(`Error fetching edge options for material type ${materialType}:`, error)
    return []
  }
}

/**
 * Create a new edge option (admin only)
 */
export async function createEdgeOption(option: EdgeOptionInput): Promise<EdgeOption | null> {
  try {
    // Verify the user has admin rights
    const isAdmin = await hasRole('admin')
    if (!isAdmin) {
      throw new Error("Only administrators can create edge options")
    }
    
    const supabase = getSupabaseClient()
    
    // Get the current user
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) {
      throw new Error("User not authenticated")
    }
    
    const { data, error } = await supabase
      .from('edge_options')
      .insert([{
        ...option,
        compatible_materials: option.compatible_materials || [],
        active: option.active !== false, // Default to true if not specified
        created_by: session.user.id,
        updated_at: new Date().toISOString()
      }])
      .select()
      .single()
    
    if (error) {
      throw error
    }
    
    return data as EdgeOption
  } catch (error) {
    console.error("Error creating edge option:", error)
    return null
  }
}

/**
 * Update an existing edge option (admin only)
 */
export async function updateEdgeOption(
  id: string, 
  updates: Partial<EdgeOptionInput>
): Promise<EdgeOption | null> {
  try {
    // Verify the user has admin rights
    const isAdmin = await hasRole('admin')
    if (!isAdmin) {
      throw new Error("Only administrators can update edge options")
    }
    
    const supabase = getSupabaseClient()
    
    const { data, error } = await supabase
      .from('edge_options')
      .update({
        ...updates,
        updated_at: new Date().toISOString()
      })
      .eq('id', id)
      .select()
      .single()
    
    if (error) {
      throw error
    }
    
    return data as EdgeOption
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
    const isAdmin = await hasRole('admin')
    if (!isAdmin) {
      throw new Error("Only administrators can update edge option status")
    }
    
    const supabase = getSupabaseClient()
    
    const { error } = await supabase
      .from('edge_options')
      .update({
        active,
        updated_at: new Date().toISOString()
      })
      .eq('id', id)
    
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
    const isAdmin = await hasRole('admin')
    if (!isAdmin) {
      throw new Error("Only administrators can delete edge options")
    }
    
    const supabase = getSupabaseClient()
    
    const { error } = await supabase
      .from('edge_options')
      .delete()
      .eq('id', id)
    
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
export async function uploadEdgeOptionImage(
  file: File,
  optionId: string
): Promise<string | null> {
  try {
    // Verify the user has admin rights
    const isAdmin = await hasRole('admin')
    if (!isAdmin) {
      throw new Error("Only administrators can upload edge option images")
    }
    
    const supabase = getSupabaseClient()
    
    // Generate a unique file path
    const filePath = `edge-options/${optionId}/${Date.now()}-${file.name}`
    
    // Upload the file to storage
    const { data, error } = await supabase
      .storage
      .from('product-images')
      .upload(filePath, file, {
        upsert: false,
        contentType: file.type
      })
    
    if (error) {
      throw error
    }
    
    // Get public URL
    const { data: { publicUrl } } = supabase
      .storage
      .from('product-images')
      .getPublicUrl(data.path)
    
    return publicUrl
  } catch (error) {
    console.error("Error uploading edge option image:", error)
    return null
  }
} 