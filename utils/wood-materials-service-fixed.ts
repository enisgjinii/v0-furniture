import { createClient } from "@/lib/supabase"
import { v4 as uuidv4 } from "uuid"

// Define types for wood materials
export interface WoodMaterial {
  id: string
  name: string
  description?: string
  category: string
  price_per_unit: number
  unit_type: string
  stock_quantity: number
  min_stock_level: number
  supplier_id?: string
  thumbnail_url?: string
  created_at: string
  updated_at: string
}

export interface NewWoodMaterial {
  name: string
  description?: string
  category: string
  price_per_unit: number
  unit_type: string
  stock_quantity: number
  min_stock_level: number
  supplier_id?: string
  thumbnail_url?: string
}

// Function to get all wood materials
export async function getWoodMaterials(): Promise<WoodMaterial[]> {
  const supabase = createClient()

  try {
    const { data, error } = await supabase.from("wood_materials").select("*").order("name")

    if (error) {
      console.error("Error fetching wood materials:", error)
      throw new Error(`Failed to fetch wood materials: ${error.message}`)
    }

    return data || []
  } catch (error) {
    console.error("Exception fetching wood materials:", error)
    throw error
  }
}

// Function to get a wood material by ID
export async function getWoodMaterialById(id: string): Promise<WoodMaterial | null> {
  const supabase = createClient()

  try {
    const { data, error } = await supabase.from("wood_materials").select("*").eq("id", id).single()

    if (error) {
      console.error(`Error fetching wood material with ID ${id}:`, error)
      throw new Error(`Failed to fetch wood material: ${error.message}`)
    }

    return data
  } catch (error) {
    console.error(`Exception fetching wood material with ID ${id}:`, error)
    throw error
  }
}

// Function to create a new wood material
export async function createWoodMaterial(material: NewWoodMaterial): Promise<WoodMaterial> {
  const supabase = createClient()

  try {
    // Get the current user
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser()

    if (userError || !user) {
      console.error("Authentication error:", userError)
      throw new Error("You must be logged in to create materials")
    }

    // Check if a material with the same name already exists
    const { data: existingMaterial, error: checkError } = await supabase
      .from("wood_materials")
      .select("id")
      .eq("name", material.name)
      .maybeSingle()

    if (checkError) {
      console.error("Error checking for existing material:", checkError)
      throw new Error(`Database error: ${checkError.message}`)
    }

    if (existingMaterial) {
      throw new Error(`A material with the name "${material.name}" already exists`)
    }

    // Create the new material with explicit user_id
    const newMaterial = {
      ...material,
      id: uuidv4(),
      created_by: user.id, // Use created_by instead of user_id if that's the column name
      // Only include user_id if the column exists in the table
      // user_id: user.id
    }

    const { data, error } = await supabase.from("wood_materials").insert([newMaterial]).select().single()

    if (error) {
      console.error("Error creating wood material:", error)

      // Handle specific error cases
      if (error.code === "23505") {
        throw new Error(`A material with the name "${material.name}" already exists`)
      } else if (error.code === "42501") {
        throw new Error("You do not have permission to create materials")
      } else {
        throw new Error(`Failed to create material: ${error.message}`)
      }
    }

    return data
  } catch (error) {
    console.error("Exception creating wood material:", error)
    throw error
  }
}

// Function to update a wood material
export async function updateWoodMaterial(id: string, updates: Partial<WoodMaterial>): Promise<WoodMaterial> {
  const supabase = createClient()

  try {
    // Get the current user
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser()

    if (userError || !user) {
      console.error("Authentication error:", userError)
      throw new Error("You must be logged in to update materials")
    }

    // Remove id from updates to prevent changing the primary key
    const { id: _, ...updateData } = updates

    const { data, error } = await supabase.from("wood_materials").update(updateData).eq("id", id).select().single()

    if (error) {
      console.error(`Error updating wood material with ID ${id}:`, error)

      // Handle specific error cases
      if (error.code === "23505") {
        throw new Error(`A material with the name "${updates.name}" already exists`)
      } else if (error.code === "42501") {
        throw new Error("You do not have permission to update this material")
      } else {
        throw new Error(`Failed to update material: ${error.message}`)
      }
    }

    return data
  } catch (error) {
    console.error(`Exception updating wood material with ID ${id}:`, error)
    throw error
  }
}

// Function to delete a wood material
export async function deleteWoodMaterial(id: string): Promise<void> {
  const supabase = createClient()

  try {
    // Get the current user
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser()

    if (userError || !user) {
      console.error("Authentication error:", userError)
      throw new Error("You must be logged in to delete materials")
    }

    const { error } = await supabase.from("wood_materials").delete().eq("id", id)

    if (error) {
      console.error(`Error deleting wood material with ID ${id}:`, error)

      // Handle specific error cases
      if (error.code === "42501") {
        throw new Error("You do not have permission to delete this material")
      } else {
        throw new Error(`Failed to delete material: ${error.message}`)
      }
    }
  } catch (error) {
    console.error(`Exception deleting wood material with ID ${id}:`, error)
    throw error
  }
}

// Function to update stock quantity
export async function updateStockQuantity(id: string, quantity: number): Promise<WoodMaterial> {
  const supabase = createClient()

  try {
    // Get the current user
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser()

    if (userError || !user) {
      console.error("Authentication error:", userError)
      throw new Error("You must be logged in to update stock quantities")
    }

    const { data, error } = await supabase
      .from("wood_materials")
      .update({ stock_quantity: quantity })
      .eq("id", id)
      .select()
      .single()

    if (error) {
      console.error(`Error updating stock quantity for material with ID ${id}:`, error)

      // Handle specific error cases
      if (error.code === "42501") {
        throw new Error("You do not have permission to update stock quantities")
      } else {
        throw new Error(`Failed to update stock quantity: ${error.message}`)
      }
    }

    return data
  } catch (error) {
    console.error(`Exception updating stock quantity for material with ID ${id}:`, error)
    throw error
  }
}

// Function to get low stock materials
export async function getLowStockMaterials(): Promise<WoodMaterial[]> {
  const supabase = createClient()

  try {
    const { data, error } = await supabase
      .from("wood_materials")
      .select("*")
      .filter("stock_quantity", "lt", "min_stock_level")
      .order("name")

    if (error) {
      console.error("Error fetching low stock materials:", error)
      throw new Error(`Failed to fetch low stock materials: ${error.message}`)
    }

    return data || []
  } catch (error) {
    console.error("Exception fetching low stock materials:", error)
    throw error
  }
}
