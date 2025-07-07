import { createClient } from "@supabase/supabase-js"

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

const supabase = createClient(supabaseUrl, supabaseAnonKey)

export interface UploadOptions {
  file: File
  bucket: string
  path: string
  entityType?: string
  entityId?: string
  onProgress?: (loaded: number, total: number) => void
}

export interface UploadResult {
  success: boolean
  publicUrl?: string
  error?: string
  fileRecord?: any
}

export async function uploadToStorage({
  file,
  bucket,
  path,
  entityType,
  entityId,
  onProgress,
}: UploadOptions): Promise<UploadResult> {
  try {
    // Upload file to Supabase Storage
    const { data: uploadData, error: uploadError } = await supabase.storage.from(bucket).upload(path, file, {
      cacheControl: "3600",
      upsert: false,
    })

    if (uploadError) {
      throw new Error(`Upload failed: ${uploadError.message}`)
    }

    // Get public URL
    const { data: urlData } = supabase.storage.from(bucket).getPublicUrl(path)

    if (!urlData?.publicUrl) {
      throw new Error("Failed to get public URL")
    }

    // Record file upload in database
    const { data: fileRecord, error: dbError } = await supabase
      .from("file_uploads")
      .insert({
        bucket_name: bucket,
        file_path: path,
        file_name: file.name,
        file_size: file.size,
        mime_type: file.type,
        public_url: urlData.publicUrl,
        entity_type: entityType,
        entity_id: entityId,
        metadata: {
          original_name: file.name,
          upload_timestamp: new Date().toISOString(),
        },
      })
      .select()
      .single()

    if (dbError) {
      console.warn("Failed to record file upload in database:", dbError)
      // Don't fail the upload if database recording fails
    }

    return {
      success: true,
      publicUrl: urlData.publicUrl,
      fileRecord,
    }
  } catch (error) {
    console.error("Storage upload error:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Upload failed",
    }
  }
}

export async function deleteFromStorage(bucket: string, path: string): Promise<boolean> {
  try {
    const { error } = await supabase.storage.from(bucket).remove([path])

    if (error) {
      throw new Error(`Delete failed: ${error.message}`)
    }

    // Also remove from file_uploads table
    await supabase.from("file_uploads").delete().eq("bucket_name", bucket).eq("file_path", path)

    return true
  } catch (error) {
    console.error("Storage delete error:", error)
    return false
  }
}

export async function listFiles(bucket: string, folder?: string) {
  try {
    const { data, error } = await supabase.storage.from(bucket).list(folder, {
      limit: 100,
      offset: 0,
    })

    if (error) {
      throw new Error(`List failed: ${error.message}`)
    }

    return data
  } catch (error) {
    console.error("Storage list error:", error)
    return []
  }
}

// Export aliases for compatibility with existing imports
export const uploadFile = uploadToStorage
export const deleteFile = deleteFromStorage
export const getPublicUrl = (bucket: string, path: string) => {
  const { data } = supabase.storage.from(bucket).getPublicUrl(path)
  return data.publicUrl
}
