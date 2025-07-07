import { createClient } from "@supabase/supabase-js"

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

const supabase = createClient(supabaseUrl, supabaseKey)

export interface UploadResult {
  success: boolean
  url?: string
  error?: string
  path?: string
}

export interface FileInfo {
  name: string
  size: number
  type: string
  lastModified: number
}

/**
 * Upload a file to Supabase storage
 */
export async function uploadToStorage(file: File, bucket: string, path?: string): Promise<UploadResult> {
  try {
    const fileName = path || `${Date.now()}-${file.name}`

    const { data, error } = await supabase.storage.from(bucket).upload(fileName, file, {
      cacheControl: "3600",
      upsert: false,
    })

    if (error) {
      console.error("Upload error:", error)
      return { success: false, error: error.message }
    }

    const { data: urlData } = supabase.storage.from(bucket).getPublicUrl(data.path)

    return {
      success: true,
      url: urlData.publicUrl,
      path: data.path,
    }
  } catch (error) {
    console.error("Upload exception:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

/**
 * Delete a file from Supabase storage
 */
export async function deleteFromStorage(bucket: string, path: string): Promise<{ success: boolean; error?: string }> {
  try {
    const { error } = await supabase.storage.from(bucket).remove([path])

    if (error) {
      console.error("Delete error:", error)
      return { success: false, error: error.message }
    }

    return { success: true }
  } catch (error) {
    console.error("Delete exception:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

/**
 * List files in a storage bucket
 */
export async function listFiles(
  bucket: string,
  path?: string,
): Promise<{ success: boolean; files?: any[]; error?: string }> {
  try {
    const { data, error } = await supabase.storage.from(bucket).list(path, {
      limit: 100,
      offset: 0,
    })

    if (error) {
      console.error("List files error:", error)
      return { success: false, error: error.message }
    }

    return { success: true, files: data }
  } catch (error) {
    console.error("List files exception:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

/**
 * Get public URL for a file
 */
export function getPublicUrl(bucket: string, path: string): string {
  const { data } = supabase.storage.from(bucket).getPublicUrl(path)

  return data.publicUrl
}

// Export aliases for compatibility
export const uploadFile = uploadToStorage
export const deleteFile = deleteFromStorage

// Export default functions
export default {
  uploadToStorage,
  deleteFromStorage,
  listFiles,
  getPublicUrl,
  uploadFile,
  deleteFile,
}
