import { getSupabaseClient } from "@/utils/supabase-client"
import { hasRole } from "@/utils/role-utils"

export interface Pattern {
  id: string
  name: string
  description?: string
  category: string
  color_hex?: string
  thumbnail_url?: string
  finish_type?: string
  price_factor: number
  created_at: string
  updated_at: string
  created_by?: string
}

export interface PatternInput {
  name: string
  description?: string
  category: string
  color_hex?: string // Changed from 'color' to 'color_hex'
  thumbnail_url?: string
  texture_url?: string
  finish_type?: string
  price_factor?: number
  length?: number
  width?: number
  thickness?: number
  texture_repeat_x?: number
  texture_repeat_y?: number
  is_premium?: boolean
  base_price?: number
  price_per_sqm?: number
  images?: any
  available_dimensions?: any
  wait_time_days?: number
}

/**
 * Get all patterns
 */
export async function getAllPatterns(): Promise<Pattern[]> {
  try {
    console.log("🔍 Fetching all patterns from database...")
    const supabase = getSupabaseClient()

    // First check if patterns table exists and is accessible
    const { data: tableCheck, error: tableError } = await supabase.from("patterns").select("count").limit(1)

    if (tableError) {
      console.error("❌ Patterns table not accessible:", tableError)
      // Return mock data for now
      return [
        {
          id: "mock-1",
          name: "Oak Natural",
          description: "Natural oak wood finish",
          category: "solid-wood",
          color_hex: "#D2B48C",
          finish_type: "natural",
          price_factor: 1.2,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        },
        {
          id: "mock-2",
          name: "Pine Stained",
          description: "Stained pine wood",
          category: "solid-wood",
          color_hex: "#8B4513",
          finish_type: "stained",
          price_factor: 1.0,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        },
        {
          id: "mock-3",
          name: "White Laminate",
          description: "Clean white laminate finish",
          category: "laminate",
          color_hex: "#FFFFFF",
          finish_type: "laminate",
          price_factor: 0.8,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        },
      ]
    }

    const { data, error } = await supabase.from("patterns").select("*").order("name", { ascending: true })

    if (error) {
      console.error("❌ Error fetching patterns:", error)
      throw error
    }

    console.log(`✅ Found ${data?.length || 0} patterns`)
    return data || []
  } catch (error) {
    console.error("❌ Error in getAllPatterns:", error)
    // Return empty array instead of throwing to prevent dashboard crash
    return []
  }
}

/**
 * Get a pattern by ID
 */
export async function getPatternById(id: string): Promise<Pattern | null> {
  try {
    const supabase = getSupabaseClient()

    const { data, error } = await supabase.from("patterns").select("*").eq("id", id).single()

    if (error) {
      if (error.code === "PGRST116") {
        return null // Not found
      }
      throw error
    }

    return data
  } catch (error) {
    console.error(`Error fetching pattern with ID ${id}:`, error)
    return null
  }
}

/**
 * Create a new pattern (admin only)
 */
export async function createPattern(pattern: PatternInput): Promise<Pattern | null> {
  try {
    // Verify the user has admin rights
    const isAdmin = await hasRole("admin")
    if (!isAdmin) {
      throw new Error("Only administrators can create patterns")
    }

    const supabase = getSupabaseClient()

    // Get the current user
    const {
      data: { session },
    } = await supabase.auth.getSession()
    if (!session) {
      throw new Error("User not authenticated")
    }

    const patternToInsert = {
      ...pattern,
      price_factor: pattern.price_factor || 1.0,
      created_by: session.user.id,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      active: true, // Set new patterns as active by default
    }

    const { data, error } = await supabase.from("patterns").insert([patternToInsert]).select().single()

    if (error) {
      throw error
    }

    return data
  } catch (error) {
    console.error("Error creating pattern:", error)
    return null
  }
}

/**
 * Update an existing pattern (admin only)
 */
export async function updatePattern(id: string, updates: Partial<PatternInput>): Promise<Pattern | null> {
  try {
    // Verify the user has admin rights
    const isAdmin = await hasRole("admin")
    if (!isAdmin) {
      throw new Error("Only administrators can update patterns")
    }

    const supabase = getSupabaseClient()

    const { data, error } = await supabase
      .from("patterns")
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
    console.error(`Error updating pattern with ID ${id}:`, error)
    return null
  }
}

/**
 * Delete a pattern (admin only)
 */
export async function deletePattern(id: string): Promise<boolean> {
  try {
    // Verify the user has admin rights
    const isAdmin = await hasRole("admin")
    if (!isAdmin) {
      throw new Error("Only administrators can delete patterns")
    }

    const supabase = getSupabaseClient()

    const { error } = await supabase.from("patterns").delete().eq("id", id)

    if (error) {
      throw error
    }

    return true
  } catch (error) {
    console.error(`Error deleting pattern with ID ${id}:`, error)
    return false
  }
}

/**
 * Get patterns by category (alias for getAllPatterns with filtering)
 */
export async function getPatternsByCategory(category: string): Promise<Pattern[]> {
  try {
    console.log(`🔍 Fetching patterns for category: ${category}`)
    const allPatterns = await getAllPatterns()

    // Filter by category if specified
    if (category && category !== "all") {
      return allPatterns.filter((pattern) => pattern.category === category || pattern.finish_type === category)
    }

    return allPatterns
  } catch (error) {
    console.error(`Error fetching patterns for category ${category}:`, error)
    return []
  }
}

/**
 * Add a new pattern (alias for createPattern)
 */
export async function addPattern(pattern: PatternInput): Promise<Pattern | null> {
  return createPattern(pattern)
}
