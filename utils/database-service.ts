import { createClient } from "@supabase/supabase-js"
import type {
  Material,
  CreateMaterialData,
  HardwareComponent,
  CreateHardwareData,
  Pattern,
  CreatePatternData,
  GalleryProject,
  CreateGalleryData,
  FileUpload,
  CreateFileUploadData,
} from "../types/database-types"

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

// Base service class
class BaseService<T, CreateT> {
  constructor(private tableName: string) {}

  async getAll(): Promise<T[]> {
    const { data, error } = await supabase
      .from(this.tableName)
      .select("*")
      .eq("is_active", true)
      .order("created_at", { ascending: false })

    if (error) {
      console.error(`Error fetching ${this.tableName}:`, error)
      throw error
    }

    return data || []
  }

  async getById(id: string): Promise<T | null> {
    const { data, error } = await supabase.from(this.tableName).select("*").eq("id", id).single()

    if (error) {
      if (error.code === "PGRST116") {
        return null // Not found
      }
      console.error(`Error fetching ${this.tableName} by id:`, error)
      throw error
    }

    return data
  }

  async create(data: CreateT): Promise<T> {
    const user = await getCurrentUser()
    const createData = {
      ...data,
      created_by: user?.id,
    }

    const { data: result, error } = await supabase.from(this.tableName).insert(createData).select().single()

    if (error) {
      console.error(`Error creating ${this.tableName}:`, error)
      throw error
    }

    return result
  }

  async update(id: string, data: Partial<CreateT>): Promise<T> {
    const { data: result, error } = await supabase
      .from(this.tableName)
      .update({ ...data, updated_at: new Date().toISOString() })
      .eq("id", id)
      .select()
      .single()

    if (error) {
      console.error(`Error updating ${this.tableName}:`, error)
      throw error
    }

    return result
  }

  async delete(id: string): Promise<void> {
    const { error } = await supabase.from(this.tableName).delete().eq("id", id)

    if (error) {
      console.error(`Error deleting ${this.tableName}:`, error)
      throw error
    }
  }

  async softDelete(id: string): Promise<T> {
    return this.update(id, { is_active: false } as Partial<CreateT>)
  }
}

// Material service
class MaterialService extends BaseService<Material, CreateMaterialData> {
  constructor() {
    super("materials")
  }

  async getByCategory(category: string): Promise<Material[]> {
    const { data, error } = await supabase
      .from("materials")
      .select("*")
      .eq("material_category", category)
      .eq("is_active", true)
      .order("name")

    if (error) {
      console.error("Error fetching materials by category:", error)
      throw error
    }

    return data || []
  }

  async searchByName(query: string): Promise<Material[]> {
    const { data, error } = await supabase
      .from("materials")
      .select("*")
      .ilike("name", `%${query}%`)
      .eq("is_active", true)
      .order("name")

    if (error) {
      console.error("Error searching materials:", error)
      throw error
    }

    return data || []
  }
}

// Hardware service
class HardwareService extends BaseService<HardwareComponent, CreateHardwareData> {
  constructor() {
    super("hardware_components")
  }

  async getByCategory(category: string): Promise<HardwareComponent[]> {
    const { data, error } = await supabase
      .from("hardware_components")
      .select("*")
      .eq("hardware_category", category)
      .eq("is_active", true)
      .order("name")

    if (error) {
      console.error("Error fetching hardware by category:", error)
      throw error
    }

    return data || []
  }

  async getByBrand(brand: string): Promise<HardwareComponent[]> {
    const { data, error } = await supabase
      .from("hardware_components")
      .select("*")
      .eq("brand", brand)
      .eq("is_active", true)
      .order("name")

    if (error) {
      console.error("Error fetching hardware by brand:", error)
      throw error
    }

    return data || []
  }
}

// Pattern service
class PatternService extends BaseService<Pattern, CreatePatternData> {
  constructor() {
    super("patterns")
  }

  async getByWoodType(woodType: string): Promise<Pattern[]> {
    const { data, error } = await supabase
      .from("patterns")
      .select("*")
      .eq("wood_type", woodType)
      .eq("is_active", true)
      .order("name")

    if (error) {
      console.error("Error fetching patterns by wood type:", error)
      throw error
    }

    return data || []
  }

  async getSeamless(): Promise<Pattern[]> {
    const { data, error } = await supabase
      .from("patterns")
      .select("*")
      .eq("seamless", true)
      .eq("is_active", true)
      .order("name")

    if (error) {
      console.error("Error fetching seamless patterns:", error)
      throw error
    }

    return data || []
  }
}

// Gallery service
class GalleryService extends BaseService<GalleryProject, CreateGalleryData> {
  constructor() {
    super("gallery_projects")
  }

  async getFeatured(): Promise<GalleryProject[]> {
    const { data, error } = await supabase
      .from("gallery_projects")
      .select("*")
      .eq("is_featured", true)
      .eq("is_public", true)
      .order("created_at", { ascending: false })

    if (error) {
      console.error("Error fetching featured projects:", error)
      throw error
    }

    return data || []
  }

  async getPublic(): Promise<GalleryProject[]> {
    const { data, error } = await supabase
      .from("gallery_projects")
      .select("*")
      .eq("is_public", true)
      .order("created_at", { ascending: false })

    if (error) {
      console.error("Error fetching public projects:", error)
      throw error
    }

    return data || []
  }
}

// File upload service
class FileUploadService extends BaseService<FileUpload, CreateFileUploadData> {
  constructor() {
    super("file_uploads")
  }

  async getByEntity(entityType: string, entityId: string): Promise<FileUpload[]> {
    const { data, error } = await supabase
      .from("file_uploads")
      .select("*")
      .eq("entity_type", entityType)
      .eq("entity_id", entityId)
      .order("created_at", { ascending: false })

    if (error) {
      console.error("Error fetching files by entity:", error)
      throw error
    }

    return data || []
  }

  async getByBucket(bucketName: string): Promise<FileUpload[]> {
    const { data, error } = await supabase
      .from("file_uploads")
      .select("*")
      .eq("bucket_name", bucketName)
      .order("created_at", { ascending: false })

    if (error) {
      console.error("Error fetching files by bucket:", error)
      throw error
    }

    return data || []
  }

  async deleteByPath(bucketName: string, filePath: string): Promise<void> {
    const { error } = await supabase
      .from("file_uploads")
      .delete()
      .eq("bucket_name", bucketName)
      .eq("file_path", filePath)

    if (error) {
      console.error("Error deleting file upload record:", error)
      throw error
    }
  }

  async create(data: CreateFileUploadData): Promise<FileUpload> {
    const user = await getCurrentUser()
    const createData = {
      ...data,
      uploaded_by: user?.id,
    }

    const { data: result, error } = await supabase.from("file_uploads").insert(createData).select().single()

    if (error) {
      console.error("Error creating file upload record:", error)
      throw error
    }

    return result
  }
}

// Export service instances
export const materialService = new MaterialService()
export const hardwareService = new HardwareService()
export const patternService = new PatternService()
export const galleryService = new GalleryService()
export const fileUploadService = new FileUploadService()

// Utility functions
export async function getCurrentUser() {
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser()

  if (error) {
    console.error("Error getting current user:", error)
    return null
  }

  return user
}

export async function checkUserPermissions(requiredRole?: string) {
  const user = await getCurrentUser()
  if (!user) {
    throw new Error("User not authenticated")
  }

  // Add role checking logic here if needed
  return user
}
