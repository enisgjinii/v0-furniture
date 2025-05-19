import { getSupabaseClient } from "@/utils/supabase-client"
import { hasRole, hasPermission } from "@/utils/role-utils"

export interface Dimension {
  width: number;
  height: number;
  thickness: number;
}

export interface EdgeOption {
  id: string;
  name: string;
  description?: string;
  price_per_meter: number;
}

export interface WoodMaterial {
  id: string;
  name: string;
  description?: string;
  material_type: string;
  available_dimensions: Dimension[];
  edge_options: EdgeOption[];
  base_price: number;
  price_per_sqm: number;
  images: { url: string; alt?: string }[];
  thumbnail_url?: string;
  wait_time_days: number;
  active: boolean;
  metadata?: Record<string, any>;
  created_at: string;
  updated_at: string;
  created_by: string;
}

export interface WoodMaterialInput {
  name: string;
  description?: string;
  material_type: string;
  available_dimensions: Dimension[];
  edge_options?: EdgeOption[];
  base_price: number;
  price_per_sqm: number;
  images?: { url: string; alt?: string }[];
  thumbnail_url?: string;
  wait_time_days?: number;
  active?: boolean;
  metadata?: Record<string, any>;
}

/**
 * Get all wood materials
 */
export async function getAllWoodMaterials(includeInactive = false): Promise<WoodMaterial[]> {
  try {
    const supabase = getSupabaseClient()
    
    let query = supabase
      .from('wood_materials')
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
    
    return data as WoodMaterial[]
  } catch (error) {
    console.error("Error fetching wood materials:", error)
    return []
  }
}

/**
 * Get a wood material by ID
 */
export async function getWoodMaterialById(id: string): Promise<WoodMaterial | null> {
  try {
    const supabase = getSupabaseClient()
    
    const { data, error } = await supabase
      .from('wood_materials')
      .select('*')
      .eq('id', id)
      .single()
    
    if (error) {
      throw error
    }
    
    return data as WoodMaterial
  } catch (error) {
    console.error(`Error fetching wood material with ID ${id}:`, error)
    return null
  }
}

/**
 * Create a new wood material (admin only)
 */
export async function createWoodMaterial(material: WoodMaterialInput): Promise<WoodMaterial | null> {
  try {
    console.log("createWoodMaterial called with:", material);
    
    // Verify the user has admin rights
    const isAdmin = await hasRole('admin')
    console.log("User is admin check result:", isAdmin);
    
    if (!isAdmin) {
      throw new Error("Only administrators can create wood materials")
    }
    
    const supabase = getSupabaseClient()
    console.log("Got Supabase client");
    
    // Get the current user
    const { data: { session }, error: sessionError } = await supabase.auth.getSession()
    
    if (sessionError) {
      console.error("Session error:", sessionError);
      throw new Error("Failed to get user session");
    }
    
    if (!session) {
      console.error("No session found");
      throw new Error("User not authenticated")
    }
    
    console.log("Creating wood material with user ID:", session.user.id);
    
    const materialToInsert = {
      ...material,
      created_by: session.user.id,
      updated_at: new Date().toISOString()
    };
    
    console.log("Final material data to insert:", materialToInsert);
    
    const { data, error } = await supabase
      .from('wood_materials')
      .insert([materialToInsert])
      .select()
      .single()
    
    if (error) {
      console.error("Database error creating wood material:", error);
      throw error
    }
    
    console.log("Wood material created successfully:", data);
    return data as WoodMaterial
  } catch (error) {
    console.error("Error creating wood material:", error)
    throw error  // Re-throw error so we can handle it in the component
  }
}

/**
 * Update an existing wood material (admin only)
 */
export async function updateWoodMaterial(
  id: string, 
  updates: Partial<WoodMaterialInput>
): Promise<WoodMaterial | null> {
  try {
    // Verify the user has admin rights
    const isAdmin = await hasRole('admin')
    if (!isAdmin) {
      throw new Error("Only administrators can update wood materials")
    }
    
    const supabase = getSupabaseClient()
    
    const { data, error } = await supabase
      .from('wood_materials')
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
    
    return data as WoodMaterial
  } catch (error) {
    console.error(`Error updating wood material with ID ${id}:`, error)
    return null
  }
}

/**
 * Toggle the active status of a wood material (admin only)
 */
export async function toggleWoodMaterialStatus(id: string, active: boolean): Promise<boolean> {
  try {
    // Verify the user has admin rights
    const isAdmin = await hasRole('admin')
    if (!isAdmin) {
      throw new Error("Only administrators can update wood material status")
    }
    
    const supabase = getSupabaseClient()
    
    const { error } = await supabase
      .from('wood_materials')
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
    console.error(`Error toggling wood material status for ID ${id}:`, error)
    return false
  }
}

/**
 * Delete a wood material (admin only)
 */
export async function deleteWoodMaterial(id: string): Promise<boolean> {
  try {
    // Verify the user has admin rights
    const isAdmin = await hasRole('admin')
    if (!isAdmin) {
      throw new Error("Only administrators can delete wood materials")
    }
    
    const supabase = getSupabaseClient()
    
    const { error } = await supabase
      .from('wood_materials')
      .delete()
      .eq('id', id)
    
    if (error) {
      throw error
    }
    
    return true
  } catch (error) {
    console.error(`Error deleting wood material with ID ${id}:`, error)
    return false
  }
}

/**
 * Upload an image for a wood material (admin only)
 */
export async function uploadWoodMaterialImage(
  file: File,
  materialId: string
): Promise<string | null> {
  try {
    // Verify the user has admin rights
    const isAdmin = await hasRole('admin')
    if (!isAdmin) {
      throw new Error("Only administrators can upload wood material images")
    }
    
    const supabase = getSupabaseClient()
    
    // Generate a unique file path
    const filePath = `wood-materials/${materialId}/${Date.now()}-${file.name}`
    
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
    console.error("Error uploading wood material image:", error)
    return null
  }
} 