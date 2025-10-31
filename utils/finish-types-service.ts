import { createServerClient } from "@supabase/ssr"
import { cookies } from "next/headers"

export interface FinishType {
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

export interface CreateFinishTypeData {
  name: string
  abbreviation: string
  description?: string
  image_url?: string
  active?: boolean
}

export interface UpdateFinishTypeData extends CreateFinishTypeData {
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

export async function getFinishTypes(): Promise<FinishType[]> {
  const supabase = await createSupabaseClient()

  const { data, error } = await supabase.from("finish_types").select("*").order("name")

  if (error) {
    console.error("Error fetching finish types:", error)
    throw error
  }

  return data || []
}

export async function getActiveFinishTypes(): Promise<FinishType[]> {
  const supabase = await createSupabaseClient()

  const { data, error } = await supabase.from("finish_types").select("*").eq("active", true).order("name")

  if (error) {
    console.error("Error fetching active finish types:", error)
    throw error
  }

  return data || []
}

export async function getFinishTypeById(id: string): Promise<FinishType | null> {
  const supabase = await createSupabaseClient()

  const { data, error } = await supabase.from("finish_types").select("*").eq("id", id).single()

  if (error) {
    console.error("Error fetching finish type by id:", error)
    return null
  }

  return data
}

export async function createFinishType(finishTypeData: CreateFinishTypeData): Promise<FinishType> {
  const supabase = await createSupabaseClient()

  const { data, error } = await supabase.from("finish_types").insert([finishTypeData]).select().single()

  if (error) {
    console.error("Error creating finish type:", error)
    throw error
  }

  return data
}

export async function updateFinishType(finishTypeData: UpdateFinishTypeData): Promise<FinishType> {
  const supabase = await createSupabaseClient()

  const { id, ...updateData } = finishTypeData

  const { data, error } = await supabase
    .from("finish_types")
    .update({ ...updateData, updated_at: new Date().toISOString() })
    .eq("id", id)
    .select()
    .single()

  if (error) {
    console.error("Error updating finish type:", error)
    throw error
  }

  return data
}

export async function deleteFinishType(id: string): Promise<void> {
  const supabase = await createSupabaseClient()

  const { error } = await supabase.from("finish_types").delete().eq("id", id)

  if (error) {
    console.error("Error deleting finish type:", error)
    throw error
  }
}
