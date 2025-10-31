import { createServerClient } from "@supabase/ssr"
import { cookies } from "next/headers"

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

async function createSupabaseClient() {
  const cookieStore = await cookies()
  return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    cookies: {
      get(name: string) {
        return cookieStore.get(name)?.value
      },
    },
  })
}

export async function getCategories(): Promise<Category[]> {
  const supabase = await createSupabaseClient()

  const { data, error } = await supabase.from("categories").select("*").order("name")

  if (error) {
    console.error("Error fetching categories:", error)
    throw error
  }

  return data || []
}

export async function getActiveCategories(): Promise<Category[]> {
  const supabase = await createSupabaseClient()

  const { data, error } = await supabase.from("categories").select("*").eq("active", true).order("name")

  if (error) {
    console.error("Error fetching active categories:", error)
    throw error
  }

  return data || []
}

export async function createCategory(categoryData: CreateCategoryData): Promise<Category> {
  const supabase = await createSupabaseClient()

  const { data, error } = await supabase.from("categories").insert([categoryData]).select().single()

  if (error) {
    console.error("Error creating category:", error)
    throw error
  }

  return data
}

export async function updateCategory(categoryData: UpdateCategoryData): Promise<Category> {
  const supabase = await createSupabaseClient()

  const { id, ...updateData } = categoryData

  const { data, error } = await supabase
    .from("categories")
    .update({ ...updateData, updated_at: new Date().toISOString() })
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
  const supabase = await createSupabaseClient()

  const { error } = await supabase.from("categories").delete().eq("id", id)

  if (error) {
    console.error("Error deleting category:", error)
    throw error
  }
}

export async function getCategoryById(id: string): Promise<Category | null> {
  const supabase = await createSupabaseClient()

  const { data, error } = await supabase.from("categories").select("*").eq("id", id).single()

  if (error) {
    console.error("Error fetching category by id:", error)
    return null
  }

  return data
}
