// Base types
export interface BaseEntity {
  id: string
  created_at: string
  updated_at: string
  created_by?: string
  is_active: boolean
}

// Material types
export interface Material extends BaseEntity {
  name: string
  description?: string
  material_category?: string
  color?: string
  finish_type?: string
  thickness?: number
  price_per_sqft?: number
  image_url?: string
  texture_url?: string
  supplier?: string
  stock_quantity?: number
  // Additional properties used in dashboard
  min_stock_level?: number
}

export interface CreateMaterialData {
  name: string
  description?: string
  material_category?: string
  color?: string
  finish_type?: string
  thickness?: number
  price_per_sqft?: number
  image_url?: string
  texture_url?: string
  supplier?: string
  stock_quantity?: number
  is_active?: boolean
}

// Hardware types
export interface HardwareComponent extends BaseEntity {
  name: string
  description?: string
  hardware_category?: string
  brand?: string
  model_number?: string
  price?: number
  image_url?: string
  model_url?: string
  specifications?: Record<string, any>
  dimensions?: Record<string, any>
  weight?: number
  material?: string
  finish?: string
  stock_quantity?: number
  // Additional properties used in operator pages
  type?: string
  inventory_count?: number
  category?: string
  manufacturer?: string
  currency?: string
  color?: string
}

export interface CreateHardwareData {
  name: string
  description?: string
  hardware_category?: string
  brand?: string
  model_number?: string
  price?: number
  image_url?: string
  model_url?: string
  specifications?: Record<string, any>
  dimensions?: Record<string, any>
  weight?: number
  material?: string
  finish?: string
  stock_quantity?: number
  is_active?: boolean
}

// Pattern types
export interface Pattern extends BaseEntity {
  name: string
  description?: string
  pattern_category?: string
  wood_type?: string
  grain_direction?: string
  image_url?: string
  texture_url?: string
  seamless?: boolean
  resolution?: string
}

export interface CreatePatternData {
  name: string
  description?: string
  pattern_category?: string
  wood_type?: string
  grain_direction?: string
  image_url?: string
  texture_url?: string
  seamless?: boolean
  resolution?: string
  is_active?: boolean
}

// Gallery types
export interface GalleryProject extends BaseEntity {
  title: string
  description?: string
  image_url?: string
  thumbnail_url?: string
  project_data?: Record<string, any>
  tags?: string[]
  is_featured?: boolean
  is_public?: boolean
  views_count?: number
  likes_count?: number
}

export interface CreateGalleryData {
  title: string
  description?: string
  image_url?: string
  thumbnail_url?: string
  project_data?: Record<string, any>
  tags?: string[]
  is_featured?: boolean
  is_public?: boolean
  views_count?: number
  likes_count?: number
}

// File upload types
export interface FileUpload {
  id: string
  bucket_name: string
  file_path: string
  file_name: string
  file_size: number
  mime_type: string
  public_url?: string
  entity_type?: string
  entity_id?: string
  metadata?: Record<string, any>
  created_at: string
  uploaded_by?: string
}

export interface CreateFileUploadData {
  bucket_name: string
  file_path: string
  file_name: string
  file_size: number
  mime_type: string
  public_url?: string
  entity_type?: string
  entity_id?: string
  metadata?: Record<string, any>
}

// Storage bucket types
export type StorageBucket = "materials" | "hardware" | "patterns" | "gallery"

// Upload response types
export interface UploadResponse {
  success: boolean
  file?: FileUpload
  error?: string
}

export interface UploadProgress {
  loaded: number
  total: number
  percentage: number
}
