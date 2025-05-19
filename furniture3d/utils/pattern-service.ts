import { getSupabaseClient } from "@/utils/supabase-client"
import { hasRole } from "@/utils/role-utils"
import type { Pattern } from "@/types/pattern-types"

// Mock patterns for fallback
const MOCK_PATTERNS: Pattern[] = [
  { id: "oak", name: "Oak", color: "#D4BE9C", color_hex: "#D4BE9C", category: "solid-wood", thumbnail_url: null },
  { id: "walnut", name: "Walnut", color: "#5C4033", color_hex: "#5C4033", category: "solid-wood", thumbnail_url: null },
  { id: "white", name: "White", color: "#FFFFFF", color_hex: "#FFFFFF", category: "premium-decor", thumbnail_url: null },
  { id: "black", name: "Black", color: "#222222", color_hex: "#222222", category: "premium-decor", thumbnail_url: null },
  { id: "grey", name: "Grey", color: "#CCCCCC", color_hex: "#CCCCCC", category: "premium-decor", thumbnail_url: null },
  { id: "beige", name: "Beige", color: "#E8D0A9", color_hex: "#E8D0A9", category: "premium-decor", thumbnail_url: null },
]

/**
 * Get all patterns from the database
 */
export async function getAllPatterns(includeInactive = false): Promise<Pattern[]> {
  try {
    console.log("PatternService: Getting all patterns")
    const supabase = getSupabaseClient()
    
    // For backwards compatibility, ensure both color and color_hex fields are present
    const { data, error } = await supabase.from("patterns").select("*").order("name")
    
    if (error) {
      console.error("PatternService: Error fetching patterns:", error)
      return MOCK_PATTERNS
    }
    
    // Map database results to Pattern type, ensuring color field is set
    return data.map(p => ({
      ...p,
      color: p.color_hex,
      finishType: p.category
    })) as Pattern[]
  } catch (error) {
    console.error("PatternService: Error in getAllPatterns:", error)
    return MOCK_PATTERNS
  }
}

/**
 * Get patterns by category
 */
export async function getPatternsByCategory(category: string): Promise<Pattern[]> {
  try {
    console.log(`PatternService: Fetching patterns with category: ${category}`)
    
    const supabase = getSupabaseClient()
    
    // Try to get patterns by category
    const { data, error } = await supabase
      .from("patterns")
      .select("*")
      .eq("category", category)
      .order("name")
    
    // If no results or error, try to get all patterns
    if (error || !data || data.length === 0) {
      console.log("PatternService: No patterns found with category, returning all patterns")
      const { data: allData, error: allError } = await supabase.from("patterns").select("*").order("name")
      
      if (allError) {
        console.error("PatternService: Error fetching all patterns:", allError)
        return MOCK_PATTERNS.filter(p => p.category === category)
      }
      
      // Map database results to Pattern type, ensuring color field is set
      return allData.map(p => ({
        ...p,
        color: p.color_hex,
        finishType: p.category
      })) as Pattern[]
    }
    
    // Map database results to Pattern type, ensuring color field is set
    return data.map(p => ({
      ...p,
      color: p.color_hex,
      finishType: p.category
    })) as Pattern[]
  } catch (error) {
    console.error("PatternService: Error in getPatternsByCategory:", error)
    return MOCK_PATTERNS.filter(p => p.category === category)
  }
}

/**
 * Get a pattern by ID
 */
export async function getPatternById(id: string): Promise<Pattern | null> {
  try {
    console.log(`PatternService: Getting pattern with ID: ${id}`)
    
    const supabase = getSupabaseClient()
    const { data, error } = await supabase.from("patterns").select("*").eq("id", id).single()
    
    if (error) {
      console.error("PatternService: Error fetching pattern by ID:", error)
      return MOCK_PATTERNS.find(p => p.id === id) || null
    }
    
    // Map database result to Pattern type, ensuring color field is set
    return {
      ...data,
      color: data.color_hex,
      finishType: data.category
    } as Pattern
  } catch (error) {
    console.error("PatternService: Error in getPatternById:", error)
    return MOCK_PATTERNS.find(p => p.id === id) || null
  }
}

/**
 * Add a new pattern to the database
 */
export async function addPattern(pattern: Omit<Pattern, "id">): Promise<Pattern | null> {
  try {
    console.log("PatternService: Adding new pattern:", JSON.stringify(pattern, null, 2))
    
    // Verify user has admin rights
    const isAdmin = await hasRole('admin')
    if (!isAdmin) {
      throw new Error("Only administrators can create patterns")
    }
    
    const supabase = getSupabaseClient()
    
    // Prepare the database record
    const patternToInsert = {
      name: pattern.name,
      category: pattern.category || pattern.finishType || 'solid', // Use category or fallback to finishType
      color_hex: pattern.color_hex || pattern.color || '#FFFFFF', // Use color_hex or fallback to color
      is_premium: pattern.is_premium || false,
      price_factor: pattern.price_factor || 1.0,
      thumbnail_url: pattern.thumbnail_url || null,
      texture_url: pattern.texture_url || null
    }
    
    console.log("PatternService: Inserting pattern record:", JSON.stringify(patternToInsert, null, 2))
    
    const { data, error } = await supabase
      .from("patterns")
      .insert([patternToInsert])
      .select()
      .single()
    
    if (error) {
      console.error("PatternService: Error inserting pattern:", error)
      throw error
    }
    
    console.log("PatternService: Pattern created successfully:", JSON.stringify(data, null, 2))
    
    // Map database result to Pattern type, ensuring color field is set
    return {
      ...data,
      color: data.color_hex,
      finishType: data.category
    } as Pattern
  } catch (error) {
    console.error("PatternService: Error in addPattern:", error)
    throw error
  }
}

/**
 * Update an existing pattern
 */
export async function updatePattern(id: string, updates: Partial<Pattern>): Promise<Pattern | null> {
  try {
    console.log(`PatternService: Updating pattern ${id} with:`, JSON.stringify(updates, null, 2))
    
    // Verify user has admin rights
    const isAdmin = await hasRole('admin')
    if (!isAdmin) {
      throw new Error("Only administrators can update patterns")
    }
    
    const supabase = getSupabaseClient()
    
    // Prepare updates for database
    const dbUpdates: any = { ...updates }
    
    // Handle field mappings
    if (updates.color && !updates.color_hex) {
      dbUpdates.color_hex = updates.color
    }
    
    if (updates.finishType && !updates.category) {
      dbUpdates.category = updates.finishType
    }
    
    // Remove fields that don't exist in the database
    delete dbUpdates.color
    delete dbUpdates.finishType
    
    const { data, error } = await supabase
      .from("patterns")
      .update(dbUpdates)
      .eq("id", id)
      .select()
      .single()
    
    if (error) {
      console.error("PatternService: Error updating pattern:", error)
      throw error
    }
    
    // Map database result to Pattern type, ensuring color field is set
    return {
      ...data,
      color: data.color_hex,
      finishType: data.category
    } as Pattern
  } catch (error) {
    console.error(`PatternService: Error in updatePattern for id ${id}:`, error)
    throw error
  }
}

/**
 * Delete a pattern
 */
export async function deletePattern(id: string): Promise<boolean> {
  try {
    console.log(`PatternService: Deleting pattern ${id}`)
    
    // Verify user has admin rights
    const isAdmin = await hasRole('admin')
    if (!isAdmin) {
      throw new Error("Only administrators can delete patterns")
    }
    
    const supabase = getSupabaseClient()
    const { error } = await supabase.from("patterns").delete().eq("id", id)
    
    if (error) {
      console.error("PatternService: Error deleting pattern:", error)
      throw error
    }
    
    return true
  } catch (error) {
    console.error(`PatternService: Error in deletePattern for id ${id}:`, error)
    throw error
  }
}

/**
 * Upload a texture image for a pattern
 */
export async function uploadPatternTexture(file: File, patternId: string): Promise<string | null> {
  try {
    console.log(`PatternService: Uploading texture for pattern ${patternId}`)
    
    // Verify user has admin rights
    const isAdmin = await hasRole('admin')
    if (!isAdmin) {
      throw new Error("Only administrators can upload pattern textures")
    }
    
    const supabase = getSupabaseClient()
    
    // Generate a unique file path
    const filePath = `patterns/${patternId}/${Date.now()}-${file.name}`
    
    // Upload the file to storage
    const { data, error } = await supabase
      .storage
      .from('product-images')
      .upload(filePath, file, {
        upsert: false,
        contentType: file.type
      })
    
    if (error) {
      console.error("PatternService: Error uploading pattern texture:", error)
      throw error
    }
    
    // Get public URL
    const { data: { publicUrl } } = supabase
      .storage
      .from('product-images')
      .getPublicUrl(data.path)
    
    // Update the pattern with the new texture URL
    await supabase
      .from("patterns")
      .update({ texture_url: publicUrl })
      .eq("id", patternId)
    
    return publicUrl
  } catch (error) {
    console.error("PatternService: Error in uploadPatternTexture:", error)
    return null
  }
}
