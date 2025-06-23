import { getSupabaseClient } from "@/utils/supabase-client"

export interface FileStorageRecord {
  id: string
  bucket_name: string
  file_path: string
  file_name: string
  file_size: number
  mime_type: string
  public_url: string | null
  metadata: Record<string, any>
  uploaded_by: string | null
  created_at: string
  updated_at: string
}

export interface HardwareComponentFile {
  file_id: string
  file_path: string
  file_name: string
  public_url: string | null
  file_type: "image" | "model" | "thumbnail"
  mime_type: string
  file_size: number
  display_order: number
}

/**
 * Upload a file and store metadata in our custom file storage system
 */
export async function uploadFile(file: File, bucketName: string, filePath: string): Promise<FileStorageRecord | null> {
  try {
    const supabase = getSupabaseClient()

    // Get current user
    const {
      data: { session },
    } = await supabase.auth.getSession()

    if (!session) {
      throw new Error("User not authenticated")
    }

    // For now, we'll simulate file upload by creating a public URL
    // In a real implementation, you'd upload to your server's public directory
    const publicUrl = `/uploads/${bucketName}/${filePath}`

    // Store file metadata in our custom table
    const { data, error } = await supabase
      .from("file_storage")
      .insert([
        {
          bucket_name: bucketName,
          file_path: filePath,
          file_name: file.name,
          file_size: file.size,
          mime_type: file.type,
          public_url: publicUrl,
          uploaded_by: session.user.id,
          metadata: {
            original_name: file.name,
            upload_timestamp: new Date().toISOString(),
          },
        },
      ])
      .select()
      .single()

    if (error) {
      throw error
    }

    return data as FileStorageRecord
  } catch (error) {
    console.error("Error uploading file:", error)
    return null
  }
}

/**
 * Associate a file with a hardware component
 */
export async function linkFileToHardwareComponent(
  hardwareComponentId: string,
  fileId: string,
  fileType: "image" | "model" | "thumbnail",
  displayOrder = 0,
): Promise<boolean> {
  try {
    const supabase = getSupabaseClient()

    const { error } = await supabase.from("hardware_component_files").insert([
      {
        hardware_component_id: hardwareComponentId,
        file_id: fileId,
        file_type: fileType,
        display_order: displayOrder,
      },
    ])

    if (error) {
      throw error
    }

    return true
  } catch (error) {
    console.error("Error linking file to hardware component:", error)
    return false
  }
}

/**
 * Get all files for a hardware component
 */
export async function getHardwareComponentFiles(hardwareComponentId: string): Promise<HardwareComponentFile[]> {
  try {
    const supabase = getSupabaseClient()

    const { data, error } = await supabase.rpc("get_hardware_component_files", {
      component_id: hardwareComponentId,
    })

    if (error) {
      throw error
    }

    return data as HardwareComponentFile[]
  } catch (error) {
    console.error("Error fetching hardware component files:", error)
    return []
  }
}

/**
 * Delete a file and its associations
 */
export async function deleteFile(fileId: string): Promise<boolean> {
  try {
    const supabase = getSupabaseClient()

    // Delete file associations first (cascade will handle this, but being explicit)
    await supabase.from("hardware_component_files").delete().eq("file_id", fileId)

    // Delete file record
    const { error } = await supabase.from("file_storage").delete().eq("id", fileId)

    if (error) {
      throw error
    }

    return true
  } catch (error) {
    console.error("Error deleting file:", error)
    return false
  }
}

/**
 * Get files by bucket name
 */
export async function getFilesByBucket(bucketName: string): Promise<FileStorageRecord[]> {
  try {
    const supabase = getSupabaseClient()

    const { data, error } = await supabase
      .from("file_storage")
      .select("*")
      .eq("bucket_name", bucketName)
      .order("created_at", { ascending: false })

    if (error) {
      throw error
    }

    return data as FileStorageRecord[]
  } catch (error) {
    console.error(`Error fetching files from bucket ${bucketName}:`, error)
    return []
  }
}
