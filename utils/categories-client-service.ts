import { createBrowserClient } from "@supabase/ssr"

export interface Category {
  id: string
  name: string
  abbreviation: string
  description?: string
  image_url?: string
  active: boolean
  created_at: string
  updated_at: string
  created_by?: string
}

export interface CreateCategoryData {
  name: string
  abbreviation: string
  description?: string
  image_url?: string
  active?: boolean
}

export interface UpdateCategoryData extends CreateCategoryData {
  id: string
}

function createSupabaseClient() {
  return createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!)
}

export async function getCategories(): Promise<Category[]> {
  const supabase = createSupabaseClient()

  const { data, error } = await supabase.from("categories").select("*").order("name")

  if (error) {
    console.error("Error fetching categories:", error)
    throw error
  }

  return data || []
}

export async function getCategoryById(id: string): Promise<Category | null> {
  const supabase = createSupabaseClient()

  const { data, error } = await supabase.from("categories").select("*").eq("id", id).single()

  if (error) {
    console.error("Error fetching category by id:", error)
    return null
  }

  return data
}

export async function createCategory(categoryData: CreateCategoryData): Promise<Category> {
  const supabase = createSupabaseClient()

  const { data, error } = await supabase.from("categories").insert([categoryData]).select().single()

  if (error) {
    console.error("Error creating category:", error)
    throw error
  }

  return data
}

export async function updateCategory(id: string, categoryData: Omit<UpdateCategoryData, "id">): Promise<Category> {
  const supabase = createSupabaseClient()

  const { data, error } = await supabase
    .from("categories")
    .update({ ...categoryData, updated_at: new Date().toISOString() })
    .eq("id", id)
    .select()
    .single()

  if (error) {
    console.error("Error updating category:", error)
    throw error
  }

  return data
}

export async function deleteCategory(id: string): Promise<void> {
  const supabase = createSupabaseClient()

  const { error } = await supabase.from("categories").delete().eq("id", id)

  if (error) {
    console.error("Error deleting category:", error)
    throw error
  }
}
