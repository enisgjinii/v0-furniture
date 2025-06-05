import { getSupabaseClient } from "@/lib/supabase"
import type { Pattern } from "@/types"
import { hasRole } from "./user-service"

export async function addPattern(pattern: Omit<Pattern, "id">): Promise<Pattern | null> {
  try {
    console.log("=== Creating Pattern ===")
    console.log("Input data:", JSON.stringify(pattern, null, 2))

    // Check database connection first
    const supabase = getSupabaseClient()
    const { data: connectionTest } = await supabase.from("patterns").select("count").limit(1)
    console.log("Database connection test result:", connectionTest)

    // Get the current user
    const {
      data: { session },
      error: sessionError,
    } = await supabase.auth.getSession()

    if (sessionError) {
      console.error("Session error:", sessionError)
      throw new Error(`Session error: ${sessionError.message}`)
    }

    if (!session) {
      console.error("No session found")
      throw new Error("User not authenticated")
    }

    console.log("User session:", {
      userId: session.user.id,
      email: session.user.email,
    })

    // Verify the user has admin rights with detailed logging
    console.log("Checking admin rights...")
    const isAdmin = await hasRole("admin")
    console.log("Admin check result:", isAdmin)

    // For setles.si users, bypass role check
    const isSetlesUser = session.user.email?.includes("@setles.si")
    console.log("Is setles.si user:", isSetlesUser)

    if (!isAdmin && !isSetlesUser) {
      throw new Error("Only administrators can create patterns")
    }

    const dataToInsert = {
      name: pattern.name,
      category: pattern.category || pattern.finishType || "solid",
      color_hex: pattern.color_hex || pattern.color || "#FFFFFF",
      is_premium: pattern.is_premium || false,
      price_factor: pattern.price_factor || 1.0,
      thumbnail_url: pattern.thumbnail_url || null,
      texture_url: pattern.texture_url || null,
    }

    console.log("Final data to insert:", JSON.stringify(dataToInsert, null, 2))

    const { data, error } = await supabase.from("patterns").insert([dataToInsert]).select().single()

    if (error) {
      console.error("Database insert error:", error)
      console.error("Error details:", {
        message: error.message,
        details: error.details,
        hint: error.hint,
        code: error.code,
      })
      throw new Error(`Database error: ${error.message}`)
    }

    console.log("Pattern created successfully:", data)

    return {
      ...data,
      color: data.color_hex,
      finishType: data.category,
    } as Pattern
  } catch (error) {
    console.error("=== Pattern Creation Failed ===")
    console.error("Error:", error)
    throw error
  }
}

export async function getPatternsByCategory(category: string): Promise<Pattern[]> {
  try {
    console.log(`PatternService: Fetching patterns with category: ${category}`)

    const supabase = getSupabaseClient()

    // Try to get patterns by category
    const { data, error } = await supabase.from("patterns").select("*").eq("category", category).order("name")

    // If no results or error, try to get all patterns
    if (error || !data || data.length === 0) {
      console.log("PatternService: No patterns found with category, returning all patterns")
      const { data: allData, error: allError } = await supabase.from("patterns").select("*").order("name")

      if (allError) {
        console.error("PatternService: Error fetching all patterns:", allError)
        return []
      }

      // Map database results to Pattern type, ensuring color field is set
      return allData.map((p) => ({
        ...p,
        color: p.color_hex,
        finishType: p.category,
      })) as Pattern[]
    }

    // Map database results to Pattern type, ensuring color field is set
    return data.map((p) => ({
      ...p,
      color: p.color_hex,
      finishType: p.category,
    })) as Pattern[]
  } catch (error) {
    console.error("PatternService: Error in getPatternsByCategory:", error)
    return []
  }
}

export async function getPatternById(id: string): Promise<Pattern | null> {
  try {
    console.log(`PatternService: Getting pattern with ID: ${id}`)

    const supabase = getSupabaseClient()
    const { data, error } = await supabase.from("patterns").select("*").eq("id", id).single()

    if (error) {
      console.error("PatternService: Error fetching pattern by ID:", error)
      return null
    }

    // Map database result to Pattern type, ensuring color field is set
    return {
      ...data,
      color: data.color_hex,
      finishType: data.category,
    } as Pattern
  } catch (error) {
    console.error("PatternService: Error in getPatternById:", error)
    return null
  }
}

export async function getAllPatterns(includeInactive = false): Promise<Pattern[]> {
  try {
    console.log("PatternService: Getting all patterns")
    const supabase = getSupabaseClient()

    // For backwards compatibility, ensure both color and color_hex fields are present
    const { data, error } = await supabase.from("patterns").select("*").order("name")

    if (error) {
      console.error("PatternService: Error fetching patterns:", error)
      return []
    }

    // Map database results to Pattern type, ensuring color field is set
    return data.map((p) => ({
      ...p,
      color: p.color_hex,
      finishType: p.category,
    })) as Pattern[]
  } catch (error) {
    console.error("PatternService: Error in getAllPatterns:", error)
    return []
  }
}

export async function updatePattern(id: string, updates: Partial<Pattern>): Promise<Pattern | null> {
  try {
    console.log(`PatternService: Updating pattern ${id} with:`, JSON.stringify(updates, null, 2))

    // Verify user has admin rights
    const isAdmin = await hasRole("admin")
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

    const { data, error } = await supabase.from("patterns").update(dbUpdates).eq("id", id).select().single()

    if (error) {
      console.error("PatternService: Error updating pattern:", error)
      throw error
    }

    // Map database result to Pattern type, ensuring color field is set
    return {
      ...data,
      color: data.color_hex,
      finishType: data.category,
    } as Pattern
  } catch (error) {
    console.error(`PatternService: Error in updatePattern for id ${id}:`, error)
    throw error
  }
}

export async function deletePattern(id: string): Promise<boolean> {
  try {
    console.log(`PatternService: Deleting pattern ${id}`)

    // Verify user has admin rights
    const isAdmin = await hasRole("admin")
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
